/* PGS default website content.
 * Used to pre-render pages and as a fallback when the database is not yet connected.
 * Once Supabase is connected, content managed in the admin dashboard replaces these defaults. */
(function (root) {
  'use strict';
  var company = {
    name: 'Potlako Geotechnical Solutions',
    short_name: 'PGS',
    tagline: 'Engineering the Ground. Securing the Future.',
    established: '2021',
    registration_no: '2021/789154/07',
    tax_reference: '9660603185',
    phone_primary: '+27 71 221 1641',
    phone_secondary: '+27 76 646 5062',
    whatsapp_number: '+27 71 221 1641',
    email: 'potlakogeotech@gmail.com',
    address: 'No. 64 Lekgwareng, Ga-Nchabeleng, Polokwane, Limpopo, 0741, South Africa',
    map_query: 'Lekgwareng, Ga-Nchabeleng, Limpopo, South Africa'
  };

  var I = '/assets/img/';
  var services = [
    // GEOTECHNICAL
    { slug: 'geotechnical-investigations', category: 'geotechnical', icon: 'layers', title: 'Geotechnical Investigations',
      summary: 'Subsurface investigations that tell you what you are building on before you commit capital.',
      description: 'We plan and carry out site investigations using test pits, in-situ testing such as Dynamic Cone Penetrometer (DCP) probing, and systematic logging. The findings are compiled into practical recommendations that support foundation design, earthworks planning and risk management for residential, commercial, industrial and mining developments.',
      image_url: I + 'projects/eaglescrest-tp01-pit.jpg' },
    { slug: 'soil-profiling', category: 'geotechnical', icon: 'ruler', title: 'Soil Profiling',
      summary: 'Layer-by-layer description of the soil horizons on your site.',
      description: 'Our field team logs and measures each soil horizon exposed in test pits, recording depth, colour, consistency, structure, soil type and origin. Accurate profiles help engineers and developers understand bearing conditions, potential problem soils and excavation requirements.',
      image_url: I + 'team/soil-profiling.jpg' },
    { slug: 'sampling', category: 'geotechnical', icon: 'flask', title: 'Soil, Rock and Material Sampling',
      summary: 'Representative disturbed and undisturbed samples, correctly labelled and handled.',
      description: 'We collect representative soil, rock and construction material samples from each test position, labelling them by site, erf, date and test pit reference so that every result can be traced back to its exact location.',
      image_url: I + 'projects/eaglescrest-tp01-samples.jpg' },
    { slug: 'laboratory-testing-coordination', category: 'geotechnical', icon: 'clipboard', title: 'Laboratory Testing Coordination',
      summary: 'We manage the sample-to-laboratory process for you.',
      description: 'PGS coordinates the submission of samples to suitable materials-testing laboratories, specifies the tests required for the project objectives, tracks progress and interprets the results within the context of the site investigation.',
      image_url: I + 'projects/heads-tp01.jpg' },
    { slug: 'groundwater-flow-analysis', category: 'geotechnical', icon: 'flow', title: 'Groundwater Flow Analysis',
      summary: 'Understanding how groundwater moves beneath and around your site.',
      description: 'We assess groundwater levels, seepage and likely flow directions to identify risks to foundations, excavations and slopes, and to inform drainage, dewatering and water-resource decisions.',
      image_url: '' },
    { slug: 'site-characterisation', category: 'geotechnical', icon: 'map', title: 'Site Characterisation',
      summary: 'A complete picture of ground, groundwater and site conditions.',
      description: 'Site characterisation combines desktop review, field observations, in-situ testing and sampling into one clear description of site conditions, giving design teams the information they need for confident planning.',
      image_url: I + 'team/field-team-dcp.jpg' },
    // HYDROLOGICAL
    { slug: 'groundwater-geophysical-surveys', category: 'hydrological', icon: 'wave', title: 'Groundwater Geophysical Surveys',
      summary: 'Geophysical techniques to identify promising groundwater targets.',
      description: 'Using geophysical survey equipment and interpretation of local geology, we identify subsurface features such as fractures, contacts and weathered zones that are likely to hold groundwater, reducing the risk of drilling dry holes.' },
    { slug: 'borehole-siting', category: 'hydrological', icon: 'pin', title: 'Borehole Siting',
      summary: 'Selecting the best position to drill, based on data.',
      description: 'Survey results, geology and practical site constraints are combined to recommend the most favourable drilling positions, together with an indication of expected drilling depth.' },
    { slug: 'borehole-drilling', category: 'hydrological', icon: 'drill', title: 'Borehole Drilling',
      summary: 'Drilling of water boreholes for domestic, agricultural, commercial and industrial use.',
      description: 'We manage borehole drilling from mobilisation to completion, logging the formations encountered and recording water strikes so that the borehole can be properly completed and tested.' },
    { slug: 'borehole-yield-testing', category: 'hydrological', icon: 'gauge', title: 'Borehole Yield Testing',
      summary: 'Know how much water your borehole can sustainably deliver.',
      description: 'Pumping tests measure drawdown and recovery to establish a sustainable abstraction rate, helping you size pumps correctly and protect the long-term performance of the borehole.' },
    { slug: 'borehole-cleaning', category: 'hydrological', icon: 'sparkle', title: 'Borehole Cleaning',
      summary: 'Removing silt, sand and debris to restore performance.',
      description: 'Over time boreholes can collect sediment and debris that reduce yield and damage pumps. We clean out boreholes to restore flow and extend the life of your equipment.' },
    { slug: 'borehole-rehabilitation', category: 'hydrological', icon: 'refresh', title: 'Borehole Rehabilitation',
      summary: 'Bringing under-performing or collapsed boreholes back into service.',
      description: 'We investigate the cause of declining performance and carry out appropriate rehabilitation work, which may include cleaning, development and replacement of damaged components.' },
    { slug: 'borehole-casing-installation', category: 'hydrological', icon: 'pipe', title: 'Borehole Casing Installation',
      summary: 'Correct casing to keep your borehole stable and protected.',
      description: 'Casing is installed to support unstable formations and protect the borehole from collapse and surface contamination, using materials suited to the borehole conditions.' },
    { slug: 'submersible-pump-installation', category: 'hydrological', icon: 'pump', title: 'Submersible Pump Installation',
      summary: 'Pump selection and installation matched to your borehole and demand.',
      description: 'Using the borehole yield and your water demand, we install submersible pumps at the correct depth, with the appropriate rising main, cabling and fittings.' },
    { slug: 'pump-replacement', category: 'hydrological', icon: 'swap', title: 'Pump Replacement',
      summary: 'Fast removal and replacement of failed or worn pumps.',
      description: 'We safely retrieve failed pumps, assess the installation and replace the pump and associated components to get your water supply running again.' },
    { slug: 'water-sampling', category: 'hydrological', icon: 'drop', title: 'Water Sampling',
      summary: 'Correctly collected samples for reliable analysis.',
      description: 'Water samples are collected, preserved and transported following accepted sampling practice so that laboratory results truly represent your water source.' },
    { slug: 'water-quality-testing', category: 'hydrological', icon: 'check', title: 'Water Quality Testing',
      summary: 'Is your water fit for its intended use?',
      description: 'We arrange analysis of borehole water through an analytical laboratory and help you understand the results for drinking, livestock, irrigation or industrial use.' },
    // SURVEY
    { slug: 'borehole-water-survey', category: 'survey', icon: 'search', title: 'Borehole Water Survey',
      summary: 'Accurate data. Reliable results. Informed decisions.',
      description: 'Before you invest in drilling, a borehole water survey assesses the groundwater potential of your property. We review the local geology, carry out a field geophysical survey, and recommend drilling positions with an indication of expected depth, so that you can make an informed decision.' }
  ];
  services.forEach(function (s, i) { s.sort_order = i + 1; s.is_published = true; if (!s.image_url) s.image_url = ''; });

  var projects = [
    { id: 'heads-erf-4528', title: 'Geotechnical Site Investigation, Erf 4528',
      location: 'The Heads Estate, Lydenburg, Mpumalanga', client_name: 'The Heads Estate',
      project_date: '2026-07-02',
      services: ['Geotechnical Investigations', 'Soil Profiling', 'Soil, Rock and Material Sampling', 'DCP Testing'],
      description: 'Geotechnical fieldwork on a residential erf within The Heads Estate. The scope included test pit excavation (TP01), soil profiling and sampling, and Dynamic Cone Penetrometer testing (DCP02) to assess in-situ ground conditions.',
      cover_image_url: I + 'projects/heads-tp01.jpg', sort_order: 1, is_published: true,
      images: [
        { image_url: I + 'projects/heads-tp01.jpg', caption: 'Test pit TP01 with soil samples laid out for logging' },
        { image_url: I + 'projects/heads-dcp02.jpg', caption: 'DCP test position DCP02' }
      ] },
    { id: 'eaglescrest-erf-4969', title: 'Geotechnical Site Investigation, Erf 4969',
      location: 'Eagles Crest Estate, Bendor, Polokwane, Limpopo', client_name: 'Eagles Crest Estate',
      project_date: '2026-07-09',
      services: ['Geotechnical Investigations', 'Soil Profiling', 'Soil, Rock and Material Sampling', 'DCP Testing'],
      description: 'Geotechnical fieldwork on Erf 4969 in Eagles Crest Estate, Bendor. Test pits including TP01 and TP03 were excavated, profiled and sampled, with soil and rock materials from each horizon laid out and recorded.',
      cover_image_url: I + 'projects/eaglescrest-tp01-samples.jpg', sort_order: 2, is_published: true,
      images: [
        { image_url: I + 'projects/eaglescrest-tp01-samples.jpg', caption: 'TP01 soil and rock samples by horizon' },
        { image_url: I + 'projects/eaglescrest-tp01-pit.jpg', caption: 'Test pit TP01 exposing the soil profile' },
        { image_url: I + 'projects/eaglescrest-tp03.jpg', caption: 'TP03 samples' }
      ] }
  ];

  var fieldwork = [
    { image_url: I + 'team/pgs-team.jpg', caption: 'The PGS team on site' },
    { image_url: I + 'team/field-team-dcp.jpg', caption: 'PGS field team carrying out DCP testing and recording results' },
    { image_url: I + 'team/soil-profiling.jpg', caption: 'Measuring and logging the soil profile inside a test pit' }
  ];

  // Team profiles are intentionally empty until the company supplies verified names and details.
  var team = [];

  root.PGS_DATA = { company: company, services: services, projects: projects, fieldwork: fieldwork, team: team };
})(typeof window !== 'undefined' ? window : globalThis);
