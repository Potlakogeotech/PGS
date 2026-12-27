import subprocess, time, os, json, sys, re
from playwright.sync_api import sync_playwright
SITE='/home/claude/pgs/site'; PORT=8123; BASE=f'http://localhost:{PORT}'
OUT='/home/claude/pgs/tests/shots'; os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',SITE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
MOCK=open('/home/claude/pgs/tests/mock-supabase.js').read()
SAMPLE=open(SITE+'/assets/img/projects/heads-tp01.jpg','rb').read()
results=[]; 
def ok(name,cond,detail=''):
    results.append((name,bool(cond),detail)); print(('PASS ' if cond else 'FAIL ')+name+(' :: '+str(detail) if detail and not cond else ''))
PAGES=['/','/about.html','/services.html','/projects.html','/team.html','/quote.html','/contact.html','/404.html','/admin/']

def setup(ctx, configured):
    def ext(route):
        u=route.request.url
        if 'fonts.googleapis.com' in u: return route.fulfill(status=200,content_type='text/css',body='')
        if 'fonts.gstatic.com' in u: return route.fulfill(status=404,body='')
        if 'google.com/maps' in u: return route.fulfill(status=200,content_type='text/html',body='<html><body>map</body></html>')
        if 'cdn.jsdelivr.net' in u: return route.fulfill(status=200,content_type='application/javascript',body=MOCK)
        if 'mock.supabase.co' in u: return route.fulfill(status=200,content_type='image/jpeg',body=SAMPLE)
        return route.abort()
    ctx.route(re.compile(r'^https?://(?!localhost).*'), ext)
    if configured:
        ctx.route(BASE+'/assets/js/config.js*', lambda r: r.fulfill(status=200,content_type='application/javascript',
            body="window.PGS_CONFIG={supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'anon-public-key',maxUploadMB:10};"))

def watch(page, bucket):
    page.on('console', lambda m: bucket.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: bucket.append('PAGEERROR '+str(e)))

def broken_images(page):
    page.evaluate("""async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){window.scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,80));}window.scrollTo({top:0,behavior:'instant'})}""")
    page.wait_for_timeout(900)
    return page.evaluate("""()=>[...document.images].filter(i=>i.currentSrc&&i.complete&&i.naturalWidth===0).map(i=>i.currentSrc)""")

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1228/chrome-linux64/chrome')
    # ===== Phase 1: database NOT configured =====
    ctx=b.new_context(viewport={'width':1366,'height':900}); setup(ctx,False); errs=[]
    page=ctx.new_page(); watch(page,errs)
    links=set()
    for path in PAGES:
        r=page.goto(BASE+path); page.wait_for_load_state('networkidle')
        ok(f'[static] {path} loads 200', r.status==200, r.status)
        ok(f'[static] {path} has title+description', page.title() and (path=='/admin/' or page.locator('meta[name=description]').count()==1))
        bi=broken_images(page); ok(f'[static] {path} no broken images', not bi, bi)
        ok(f'[static] {path} all reveals shown after scroll', page.evaluate("[...document.querySelectorAll('.reveal:not(.in)')].filter(e=>e.offsetParent!==null).length")==0)
        for h in page.eval_on_selector_all('a[href^="/"]','els=>els.map(e=>e.getAttribute("href"))'): links.add(h.split('#')[0].split('?')[0])
        if path in ['/','/services.html','/projects.html','/quote.html','/contact.html','/about.html','/team.html']:
            page.screenshot(path=f'{OUT}/desktop{path.replace("/","_") or "_home"}.png',full_page=True)
    import urllib.request
    for l in sorted(links):
        try: code=urllib.request.urlopen(BASE+l).status
        except Exception as e: code=str(e)
        ok(f'[links] internal link {l}', code==200, code)
    # hash targets exist
    page.goto(BASE+'/services.html')
    for h in ['geotechnical','hydrological','borehole-water-survey','soil-profiling','borehole-drilling']:
        ok(f'[links] services.html#{h} target exists', page.locator('#'+h).count()==1)
    ok('[home] hero buttons', page.goto(BASE+'/') and page.get_by_role('link',name='Explore Our Services').count()==1 and page.get_by_role('link',name='Request a Quote').count()>=1)
    ok('[services] 18 service cards', page.goto(BASE+'/services.html') and page.locator('.svc-card').count()==18, page.locator('.svc-card').count())
    # lightbox
    page.goto(BASE+'/projects.html'); page.click('[data-gallery="1"]'); page.wait_for_timeout(300)
    ok('[projects] lightbox opens', page.locator('#lightbox[open]').count()==1)
    cap1=page.inner_text('.lb-cap'); page.click('.lb-next'); cap2=page.inner_text('.lb-cap')
    ok('[projects] lightbox next works', cap1!=cap2, (cap1,cap2)); page.click('.lb-close'); ok('[projects] lightbox closes', page.locator('#lightbox[open]').count()==0)
    # quote form validation & unconfigured fallback
    page.goto(BASE+'/quote.html?service=Borehole%20Drilling'); page.wait_for_timeout(300)
    ok('[quote] service prefilled from link', page.input_value('#q-service')=='Borehole Drilling')
    page.click('#quote-form button[type=submit]')
    ok('[quote] empty submit shows errors', page.locator('#quote-form .field.invalid').count()>=6, page.locator('#quote-form .field.invalid').count())
    page.fill('#q-name','Thabo Test'); page.fill('#q-company','Test Mining'); page.fill('#q-email','bad-email'); page.fill('#q-phone','071 234 5678')
    page.fill('#q-location','Mokopane'); page.fill('#q-desc','Need a borehole survey and drilling at our site office.'); page.check('input[name=consent]')
    page.wait_for_timeout(2600); page.click('#quote-form button[type=submit]')
    ok('[quote] invalid email rejected', page.locator('#q-email').evaluate('e=>e.closest(".field").classList.contains("invalid")'))
    page.fill('#q-email','thabo@example.com'); page.click('#quote-form button[type=submit]'); page.wait_for_timeout(500)
    st=page.inner_text('#quote-form .form-status')
    ok('[quote] unconfigured DB: honest not-sent message', 'have not been sent' in st, st)
    ok('[quote] unconfigured DB: email fallback link', page.locator('#quote-form a[href^="mailto:potlakogeotech@gmail.com?subject="]').count()==1)
    ok('[quote] unconfigured DB: WhatsApp fallback link', page.locator('#quote-form a[href^="https://wa.me/27712211641?text="]').count()==1)
    # contact links
    page.goto(BASE+'/contact.html')
    ok('[contact] tel links', page.locator('a[href="tel:+27712211641"]').count()>=1 and page.locator('a[href="tel:+27766465062"]').count()>=1)
    ok('[contact] WhatsApp link', page.locator('a[href="https://wa.me/27712211641"]').count()>=1)
    ok('[contact] map iframe', page.locator('iframe.map').count()==1)
    page.goto(BASE+'/admin/'); page.wait_for_timeout(300)
    ok('[admin] unconfigured shows setup notice', 'Database not connected' in page.inner_text('body'))
    ok('[static] no console errors', not errs, errs[:5])
    # mobile
    m=b.new_context(viewport={'width':375,'height':780},is_mobile=True,has_touch=True); setup(m,False); mp=m.new_page(); merrs=[]; watch(mp,merrs)
    for path in PAGES[:7]:
        mp.goto(BASE+path); mp.wait_for_load_state('networkidle')
        ov=mp.evaluate('document.documentElement.scrollWidth-window.innerWidth')
        ok(f'[mobile] {path} no horizontal overflow', ov<=1, ov)
        bi=broken_images(mp); ok(f'[mobile] {path} no broken images', not bi, bi)
        if path in ['/','/services.html','/quote.html','/contact.html']: mp.screenshot(path=f'{OUT}/mobile{path.replace("/","_") or "_home"}.png',full_page=True)
    mp.goto(BASE+'/'); ok('[mobile] menu hidden initially', not mp.is_visible('#menu a[href="/about.html"]'))
    mp.click('.nav-toggle'); ok('[mobile] menu toggle opens', mp.is_visible('#menu a[href="/about.html"]'))
    mp.screenshot(path=f'{OUT}/mobile_menu.png')
    mp.click('#menu a[href="/about.html"]'); mp.wait_for_load_state(); ok('[mobile] menu link navigates', mp.url.endswith('/about.html'))
    ok('[mobile] no console errors', not merrs, merrs[:5])
    m.close(); ctx.close()

    # ===== Phase 2: database configured (mock Supabase) =====
    ctx=b.new_context(viewport={'width':1366,'height':900}); setup(ctx,True); errs=[]; page=ctx.new_page(); watch(page,errs)
    page.goto(BASE+'/projects.html'); page.wait_for_timeout(800)
    ok('[db] projects rendered from database', page.locator('.proj-card').count()==2)
    page.goto(BASE+'/'); page.wait_for_timeout(800); ok('[db] home featured projects + CTA card', page.locator('.proj-card').count()==2 and page.locator('.proj-cta').count()==1)
    # quote submission with attachment
    page.goto(BASE+'/quote.html'); page.wait_for_timeout(500)
    page.fill('#q-name','Lerato Client'); page.fill('#q-company','Acme Construction'); page.fill('#q-email','lerato@example.com'); page.fill('#q-phone','+27 82 555 1234')
    page.select_option('#q-service','Geotechnical Investigations'); page.fill('#q-location','Bendor, Polokwane')
    page.fill('#q-desc','Geotechnical investigation for a new double-storey house on a 1000 m2 erf.'); page.check('input[name=consent]')
    page.set_input_files('#q-file', files=[{'name':'site plan.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test'}])
    page.wait_for_timeout(2600); page.click('#quote-form button[type=submit]'); page.wait_for_selector('.success-panel',timeout=5000)
    txt=page.inner_text('.success-panel'); ok('[db] quote submission success + reference', 'received and saved' in txt and 'PGS-' in txt, txt)
    ok('[db] success message does not claim email sent', 'email has been sent' not in txt.lower())
    dbs=json.loads(page.evaluate("localStorage.getItem('pgs-mockdb')"))
    enq=dbs['tables']['enquiries']; ok('[db] enquiry stored', len(enq)==1 and enq[0]['type']=='quote' and enq[0]['status']=='new', enq)
    ok('[db] attachment stored', any(k.startswith('enquiry-attachments/') for k in dbs['storage']) and enq[0]['attachment_path'])
    # contact submission
    page.goto(BASE+'/contact.html'); page.wait_for_timeout(500)
    page.fill('#c-name','Sipho Contact'); page.fill('#c-email','sipho@example.com'); page.fill('#c-phone','0761112222'); page.fill('#c-subject','Borehole question')
    page.fill('#c-msg','Can you test the yield of an existing borehole on our farm?'); page.check('#contact-form input[name=consent]')
    page.wait_for_timeout(2600); page.click('#contact-form button[type=submit]'); page.wait_for_selector('#contact-form .success-panel',timeout=5000)
    ok('[db] contact submission saved', len(json.loads(page.evaluate("localStorage.getItem('pgs-mockdb')"))['tables']['enquiries'])==2)
    # admin login
    page.goto(BASE+'/admin/'); page.wait_for_selector('#login-form')
    page.fill('#l-email','admin@pgs.test'); page.fill('#l-pass','wrong-password'); page.click('#login-form button'); page.wait_for_timeout(300)
    ok('[admin] wrong password rejected', 'Login failed' in page.inner_text('#login-msg'))
    page.fill('#l-email','nobody@pgs.test'); page.fill('#l-pass','Passw0rd!'); page.click('#login-form button'); page.wait_for_timeout(400)
    ok('[admin] non-staff account refused', 'does not have access' in page.inner_text('body'))
    page.fill('#l-email','admin@pgs.test'); page.fill('#l-pass','Passw0rd!'); page.click('#login-form button'); page.wait_for_selector('#enq-body tr')
    ok('[admin] login + enquiries listed', page.locator('#enq-body tr').count()==2)
    page.screenshot(path=f'{OUT}/admin_enquiries.png',full_page=True)
    page.fill('#enq-q','acme'); ok('[admin] search filters', page.locator('#enq-body tr').count()==1)
    page.fill('#enq-q',''); page.select_option('#enq-type','contact'); ok('[admin] type filter', page.locator('#enq-body tr').count()==1 and 'Sipho' in page.inner_text('#enq-body'))
    page.select_option('#enq-type','')
    sid=page.locator('[data-status]').first.get_attribute('data-status'); page.select_option(f'[data-status="{sid}"]','in_progress'); page.wait_for_timeout(300)
    st=[e['status'] for e in json.loads(page.evaluate("localStorage.getItem('pgs-mockdb')"))['tables']['enquiries'] if e['id']==sid][0]
    ok('[admin] status change saved', st=='in_progress', st)
    page.select_option('#enq-status','in_progress'); ok('[admin] status filter', page.locator('#enq-body tr').count()==1); page.select_option('#enq-status','')
    page.locator('[data-view]').last.click(); page.wait_for_selector('#dlg[open]')
    ok('[admin] enquiry detail shows date & attachment', 'Submitted' in page.inner_text('#dlg') and page.locator('#dl-att').count()==1)
    page.screenshot(path=f'{OUT}/admin_enquiry_detail.png')
    page.fill('#enq-notes','Called client, site visit booked.'); page.click('#enq-save'); page.wait_for_timeout(300)
    ok('[admin] notes saved', any(e.get('admin_notes')=='Called client, site visit booked.' for e in json.loads(page.evaluate("localStorage.getItem('pgs-mockdb')"))['tables']['enquiries']))
    page.click('#dlg [data-close]')
    # projects CRUD
    page.click('[data-tab=projects]'); page.wait_for_selector('#proj-add'); page.click('#proj-add')
    page.click('#proj-save'); ok('[admin] project required-field validation', page.locator('#proj-form .field.invalid').count()==3)
    page.fill('#f-title','Borehole Survey, Test Farm'); page.fill('#f-location','Ga-Nchabeleng, Limpopo'); page.fill('#f-project_date','2026-11-15')
    page.fill('#f-services','Borehole Water Survey, Borehole Siting'); page.fill('#f-description','Geophysical survey and siting of two borehole positions.')
    page.click('#proj-save'); page.wait_for_selector('#proj-files')
    page.set_input_files('#proj-files', files=[{'name':'a.jpg','mimeType':'image/jpeg','buffer':SAMPLE},{'name':'b.jpg','mimeType':'image/jpeg','buffer':SAMPLE}])
    page.click('#proj-upload'); page.wait_for_function("document.querySelectorAll('#proj-imgs .img-item').length===2",timeout=5000)
    ok('[admin] project images uploaded', True)
    page.locator('#proj-imgs [data-rm]').first.click() if False else None
    page.once('dialog', lambda d: d.accept()); page.locator('#proj-imgs [data-rm]').last.click(); page.wait_for_timeout(400)
    ok('[admin] project image removed', page.locator('#proj-imgs .img-item').count()==1)
    page.fill('#f-title','Borehole Survey, Test Farm (edited)'); page.click('#proj-save'); page.wait_for_timeout(400)
    ok('[admin] project edited', 'Borehole Survey, Test Farm (edited)' in page.inner_text('#adm-view'))
    # public sees it
    p2=ctx.new_page(); watch(p2,errs); p2.goto(BASE+'/projects.html'); p2.wait_for_timeout(900)
    ok('[db] new project visible publicly', p2.locator('.proj-card').count()==3 and '(edited)' in p2.inner_text('[data-projects]'))
    ok('[db] uploaded project image loads', not broken_images(p2)); p2.close()
    page.once('dialog', lambda d: d.accept()); page.locator('tr', has_text='(edited)').locator('[data-del]').click(); page.wait_for_timeout(400)
    ok('[admin] project deleted', '(edited)' not in page.inner_text('#adm-view'))
    # services edit
    page.click('[data-tab=services]'); page.wait_for_selector('#svc-add'); page.locator('tr',has_text='Borehole Drilling').locator('[data-edit]').click()
    page.fill('#f-summary','Updated summary for drilling.'); page.click('#svc-save'); page.wait_for_timeout(400)
    p2=ctx.new_page(); p2.goto(BASE+'/services.html'); p2.wait_for_timeout(900)
    ok('[db] service edit visible publicly', 'Updated summary for drilling.' in p2.inner_text('body')); p2.close()
    # team
    page.click('[data-tab=team]'); page.wait_for_selector('#tm-add'); page.click('#tm-add')
    page.fill('#f-name','Test Person'); page.fill('#f-position','Field Technician'); page.fill('#f-expertise','DCP testing')
    page.set_input_files('#tm-img', files=[{'name':'p.jpg','mimeType':'image/jpeg','buffer':SAMPLE}]); page.wait_for_timeout(400)
    page.click('#tm-save'); page.wait_for_timeout(400); ok('[admin] team member added', 'Test Person' in page.inner_text('#adm-view'))
    p2=ctx.new_page(); p2.goto(BASE+'/team.html'); p2.wait_for_timeout(900)
    ok('[db] team profile visible publicly', p2.is_visible('[data-team-section]') and 'Test Person' in p2.inner_text('[data-team]')); p2.close()
    # company info
    page.click('[data-tab=company]'); page.wait_for_selector('#co-form'); page.fill('#f-phone_secondary','+27 76 000 0000'); page.click('#co-form button[type=submit]'); page.wait_for_timeout(400)
    p2=ctx.new_page(); p2.goto(BASE+'/contact.html'); p2.wait_for_timeout(900)
    ok('[db] company info update reflected', p2.locator('a[href="tel:+27760000000"]').count()>=1); p2.close()
    page.click('[data-tab=company]'); page.wait_for_selector('#co-form'); page.fill('#f-phone_secondary','+27 76 646 5062'); page.click('#co-form button[type=submit]'); page.wait_for_timeout(300)
    # logout
    page.click('#logout'); page.wait_for_selector('#login-form'); ok('[admin] logout', True)
    # editor role
    page.fill('#l-email','editor@pgs.test'); page.fill('#l-pass','Passw0rd!'); page.click('#login-form button'); page.wait_for_selector('[data-tab]')
    tabs=page.eval_on_selector_all('[data-tab]','e=>e.map(x=>x.dataset.tab)'); ok('[admin] editor role: no enquiries/company tabs', tabs==['projects','services','team'], tabs)
    page.click('#logout'); page.wait_for_selector('#login-form')
    ok('[db] no console errors', not errs, errs[:5])
    b.close()
srv.terminate()
print('\n%d/%d passed'%(sum(r[1] for r in results),len(results)))
json.dump(results,open('/home/claude/pgs/tests/results.json','w'))
