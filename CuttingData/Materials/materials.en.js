/* 英文顯示文字與搜尋詞依原資料的識別碼維護；刀具入口及牌號仍由原資料提供。 */
(() => {
  'use strict';

  const groups = {
    P: { name: 'Steel', subtitle: 'Carbon steels, alloy steels and annealed tool steels' },
    M: { name: 'Stainless steel', subtitle: 'Austenitic, duplex, martensitic and ferritic grades' },
    K: { name: 'Cast iron', subtitle: 'Grey iron and ductile iron' },
    N: { name: 'Non-ferrous metals', subtitle: 'Aluminium alloys, copper and brass' },
    S: { name: 'Superalloys and titanium', subtitle: 'Nickel-based and titanium alloys' },
    H: { name: 'Hardened steel', subtitle: 'Check the measured hardness at the machining location' },
    plastics: {
      name: 'Engineering plastics',
      subtitle: 'Polyoxymethylene and polyether ether ketone',
      supportDetails: 'Share the supplier grade, filler and machining requirements with technical support.',
      reference: {
        label: 'X060 / XP9001 product information',
        note: 'Nine9 lists XP9001 for general plastic engraving. Check the specific POM or PEEK grade and filler.'
      }
    }
  };

  const products = {
    superDrill: { operation: 'Standard hole drilling' },
    superPowerDrill: { operation: 'Deep-hole drilling' },
    helix: { operation: 'Helical hole milling' }
  };

  const unknown = (note = 'Check the drawing or material certificate for the supplied condition and hardness.') =>
    ({ label: 'Condition unknown', note });
  const catalog = note => ({ label: 'General catalogue conditions', note });
  const helixTools = (pages, grade = '') => [{
    note: `Nine9 catalogue case${grade ? ` for ${grade}` : ''} (${pages}). The selector preselects the material group. Enter the hole diameter and depth to continue.`
  }];
  const reference = (note, pages, grade = '') => ({
    label: 'View catalogue case',
    note,
    tools: helixTools(pages, grade)
  });
  const solutionAnnealed = {
    label: 'Solution annealed',
    note: 'Use the actual treatment recorded on the certificate when checking product data.'
  };
  const quenchedTempered = {
    label: 'Quenched and tempered',
    note: 'Record the measured hardness at the machining location.'
  };
  const hotWorkStates = {
    unknown: unknown(),
    annealed: { label: 'Supplied annealed', note: 'Check the material certificate and hardness.' },
    hardened: {
      label: 'Hardened',
      note: 'Provide the measured HRC at the machining location to check the applicable data.'
    }
  };
  const hardenedHelixReference = {
    label: 'NC Helix Drill catalogue case, p. 125',
    note: 'The JIS column in this tool case lists SKD61 at 50 HRC. The online helical milling selector covers hardened steel below 50 HRC.'
  };
  const helixConditions = 'Review the helical milling case, then select for the actual hole dimensions and material condition.';
  const stainlessHelixConditions = 'Check the tool and hole diameter in the case, then select for the actual workpiece condition.';

  const materials = {
    s25c: {
      family: 'Carbon steel',
      keywords: ['plain carbon steel', 'mechanical structural steel'],
      note: 'The Nine9 drilling catalogue lists S25C as a carbon steel example with C < 0.3%.',
      states: {
        catalog: catalog('Start with the carbon steel option shown for S25C, then enter the finished hole diameter and drilling depth.'),
        unknown: unknown()
      }
    },
    s45c: {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'Check the drawing for the supply or heat-treatment condition of S45C and record the hardness at the machining location.',
      states: {
        reference: reference('Review the material group used in the helical milling case, then select for the actual workpiece.', 'p. 125', 'JIS S45C'),
        unknown: unknown()
      }
    },
    s50c: {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'The Nine9 drilling catalogue lists S50C as a carbon steel example with C > 0.3%.',
      states: {
        catalog: catalog('Start with the carbon steel option shown for S50C. Check measured hardness for heat-treated workpieces.'),
        unknown: unknown()
      }
    },
    ss400: {
      family: 'General structural steel',
      keywords: ['structural steel', 'rolled structural steel'],
      note: 'Record SS400 as specified on the drawing and check the product form and surface condition.',
      states: { unknown: unknown() }
    },
    scm415: {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'carburising steel'],
      note: 'For a carburised workpiece, check whether the tool will cut the hardened case or the core.',
      states: {
        catalog: catalog('Start with the low-alloy steel option shown for SCM415.'),
        'case-hardened': {
          label: 'Carburised',
          note: 'Record the surface hardness and case depth when checking tool data.'
        },
        unknown: unknown()
      }
    },
    scm440: {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'heat-treatable alloy steel'],
      note: 'Quenching and tempering change the material condition. Record hardness from the certificate or a measurement.',
      states: {
        catalog: catalog('Start with the low-alloy steel option shown for SCM440.'),
        'quenched-tempered': {
          label: quenchedTempered.label,
          note: 'Check the product limits against the hardness measured after quenching and tempering.'
        },
        unknown: unknown()
      }
    },
    skd11: {
      family: 'Cold-work tool steel',
      keywords: ['cold work die steel', 'die steel'],
      note: 'The Nine9 drilling catalogue lists SKD11 under high-alloy steel. Check the measured hardness after hardening.',
      states: {
        catalog: catalog('Start with the high-alloy steel option shown for SKD11.'),
        hardened: {
          label: 'Hardened',
          note: 'Measure HRC at the machining location and check it against the product data.'
        },
        unknown: unknown()
      }
    },
    'd2-annealed': {
      family: 'Cold-work tool steel',
      keywords: ['cold work die steel', 'soft annealed'],
      note: 'Search by the D2 grade and choose the entry that matches the annealed or hardened condition.',
      states: {
        annealed: { label: 'Confirmed annealed', note: 'Check the product data against the annealing certificate and hardness.' },
        unknown: unknown('If you only know the D2 grade, confirm whether the material was supplied annealed or has been hardened.')
      }
    },
    scm435: {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'mechanical structural alloy steel'],
      note: 'Use the material certificate to record the supplied or heat-treated condition of SCM435.',
      states: { unknown: unknown(), 'quenched-tempered': quenchedTempered }
    },
    sae1045: {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'The Nine9 NC Helix Drill catalogue lists a specific machining case for 1045 in its SAE column.',
      states: {
        reference: reference(helixConditions, 'p. 125', 'SAE 1045'),
        unknown: unknown()
      }
    },
    'en-c45': {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'When a drawing specifies C45 or 1.0503, retain the original designation and check the supply condition on the material certificate.',
      states: { unknown: unknown() }
    },
    'en-c45e': {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'The Nine9 NC Helix Drill catalogue lists a specific machining case for C45E in its DIN column.',
      states: {
        reference: reference(helixConditions, 'p. 125', 'DIN C45E'),
        unknown: unknown()
      }
    },
    sae4140: {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'heat-treatable alloy steel'],
      note: 'Check the material certificate, supplied condition and hardness for 4140.',
      states: { unknown: unknown(), 'quenched-tempered': quenchedTempered }
    },
    'en-42crmo4': {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'heat-treatable alloy steel'],
      note: 'Record the EN designation and delivery condition from the material certificate, then check the hardness at the machining location.',
      states: { unknown: unknown(), 'quenched-tempered': quenchedTempered }
    },
    'aisi-h13': {
      family: 'Hot-work tool steel',
      keywords: ['hot work die steel', 'hot-work die steel'],
      note: 'Check whether the material was supplied annealed or hardened and record its measured hardness.',
      reference: hardenedHelixReference,
      states: hotWorkStates
    },
    'en-12344': {
      family: 'Hot-work tool steel',
      keywords: ['hot work die steel', 'hot-work die steel'],
      note: 'Retain the EN grade or material number from the drawing and check the heat-treatment condition on the material certificate.',
      reference: hardenedHelixReference,
      states: hotWorkStates
    },
    'din-c45e': {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'This entry uses C45E as printed in the DIN column of the Nine9 NC Helix Drill catalogue for this machining case.',
      states: { reference: reference(helixConditions, 'p. 125', 'DIN C45E'), unknown: unknown() }
    },
    'din-ck45': {
      family: 'Medium-carbon steel',
      keywords: ['medium carbon', 'mechanical structural steel'],
      note: 'Ck45 is a DIN 17200 designation. Check the supplied condition against the original drawing and material certificate.',
      states: { unknown: unknown() }
    },
    'din-42crmo4': {
      family: 'Chromium-molybdenum alloy steel',
      keywords: ['chrome moly', 'heat-treatable alloy steel'],
      note: 'Search by the DIN 17200 designation or material number on the original drawing. Check the quench and temper condition on the certificate.',
      states: { unknown: unknown() }
    },
    'din-x40crmov5-1': {
      family: 'Hot-work tool steel',
      keywords: ['hot work die steel', 'hot-work die steel'],
      note: 'This entry retains the spelling X40CrMoV5 1 from the Nine9 catalogue’s DIN column. Check the heat treatment and hardness at the machining location.',
      reference: hardenedHelixReference,
      states: { unknown: unknown() }
    },
    sus304: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', '304 stainless steel'],
      note: 'The Nine9 drilling catalogue lists SUS304 as an example. Check for cold working or a hardened layer before machining.',
      states: {
        catalog: catalog('Start with the stainless steel option shown for SUS304.'),
        'cold-worked': {
          label: 'Cold worked',
          note: 'Record the cold-worked condition and hardness, then check the data against the actual workpiece.'
        },
        unknown: unknown()
      }
    },
    sus316: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', '316 stainless steel'],
      note: 'Use the material certificate to distinguish SUS316 from SUS316L and record the delivery condition.',
      states: { 'solution-annealed': solutionAnnealed, unknown: unknown() }
    },
    sus316l: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'low-carbon stainless'],
      note: 'Keep the L suffix when checking the material specification and supporting product data.',
      reference: {
        label: 'NC Deburring technical FAQ (Chinese)',
        note: 'The FAQ describes a SUS316L case with the 99616-13V holder and V9MT12T3CT-NC2071 insert.'
      },
      states: { 'solution-annealed': solutionAnnealed, unknown: unknown() }
    },
    sus410: {
      family: 'Martensitic stainless steel',
      keywords: ['martensitic stainless', '410 stainless steel'],
      note: 'Use the material certificate to check whether the workpiece was supplied annealed or has been hardened or tempered. Record the hardness at the machining location.',
      states: {
        unknown: unknown(),
        annealed: {
          label: 'Supplied annealed',
          note: 'Check the certificate for the annealed condition and hardness before reviewing tool data.'
        },
        'hardened-tempered': {
          label: 'Hardened or tempered',
          note: 'Gather the heat-treatment record and the hardness measured at the machining location before checking tool data.'
        }
      }
    },
    sus430: {
      family: 'Ferritic stainless steel',
      keywords: ['ferritic stainless', '430 stainless steel'],
      note: 'Check the complete grade and suffix on the material certificate. If the drawing specifies SUS430F, provide that exact designation.',
      states: {
        unknown: unknown(),
        'as-supplied': {
          label: 'Supply condition confirmed',
          note: 'Record the supply condition from the certificate and whether the machining surface has been cold worked.'
        }
      }
    },
    'duplex-2205': {
      family: 'Duplex stainless steel',
      keywords: ['duplex stainless', 'austenitic-ferritic stainless steel'],
      note: 'Check the material certificate for the complete grade designation and supplied condition.',
      states: { unknown: unknown() }
    },
    sus303: {
      family: 'Free-machining austenitic stainless steel',
      keywords: ['free-cutting stainless', 'free machining stainless'],
      note: 'Check the complete SUS303 designation and supply condition on the material certificate.',
      states: { unknown: unknown() }
    },
    aisi304: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', '304 stainless steel'],
      note: 'The Nine9 NC Helix Drill catalogue identifies a specific machining case as SAE 304.',
      states: { reference: reference(stainlessHelixConditions, 'p. 125', 'SAE 304'), unknown: unknown() }
    },
    'en-14301': {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'chromium-nickel stainless steel'],
      note: 'The Nine9 NC Helix Drill catalogue lists a specific machining case for X5CrNi18-10 in its DIN column.',
      states: { reference: reference(stainlessHelixConditions, 'p. 125', 'DIN X5CrNi18-10'), unknown: unknown() }
    },
    aisi316: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', '316 stainless steel'],
      note: 'Use the material certificate to distinguish 316 from 316L and record the delivery condition.',
      states: { unknown: unknown(), 'solution-annealed': solutionAnnealed }
    },
    aisi316l: {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'low-carbon stainless'],
      note: 'Keep the 316L designation from the drawing and record the supply condition when checking product requirements.',
      states: { unknown: unknown(), 'solution-annealed': solutionAnnealed }
    },
    'en-14401': {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'molybdenum-bearing stainless steel'],
      note: 'Check the material certificate against material number 1.4401 or grade X5CrNiMo17-12-2 as specified on the drawing.',
      states: { unknown: unknown(), 'solution-annealed': solutionAnnealed }
    },
    'en-14404': {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'low-carbon stainless'],
      note: 'Check the material certificate against material number 1.4404 or grade X2CrNiMo17-12-2 as specified on the drawing.',
      states: { unknown: unknown(), 'solution-annealed': solutionAnnealed }
    },
    'din-x5crni18-10': {
      family: 'Austenitic stainless steel',
      keywords: ['austenitic stainless', 'chromium-nickel stainless steel'],
      note: 'This entry uses X5CrNi18-10 as printed in the DIN column of the Nine9 NC Helix Drill catalogue for this machining case.',
      states: { reference: reference(stainlessHelixConditions, 'p. 125', 'DIN X5CrNi18-10'), unknown: unknown() }
    },
    fc25: {
      family: 'Grey cast iron',
      keywords: ['gray cast iron', 'grey iron'],
      note: 'The Nine9 drilling catalogue uses FC25 as a grey cast iron example.',
      states: {
        catalog: catalog('Start with the cast iron option shown for FC25. Review the data if the casting has a hard skin or sand inclusions.'),
        unknown: unknown()
      }
    },
    fc250: {
      family: 'Grey cast iron',
      keywords: ['gray cast iron', 'grey iron'],
      note: 'If the drawing specifies FC250, retain the original designation and standard edition. Also check the surface to be machined.',
      states: { unknown: unknown() }
    },
    fcd400: {
      family: 'Ductile cast iron',
      keywords: ['nodular iron', 'spheroidal graphite cast iron'],
      note: 'The directory lists FCD400. If the drawing gives a full grade suffix, check it against the material certificate.',
      states: {
        reference: reference('Use the FCD400 case to start with the cast iron group in the helical milling selector.', 'p. 121'),
        unknown: unknown()
      }
    },
    fcd500: {
      family: 'Ductile cast iron',
      keywords: ['nodular iron', 'spheroidal graphite cast iron'],
      note: 'Check the full grade designation, measured hardness and whether the casting has a hard skin.',
      states: { unknown: unknown() }
    },
    'din-gg25': {
      family: 'Grey cast iron',
      keywords: ['gray cast iron', 'grey iron'],
      note: 'Search for GG25 or the material number on the original DIN 1691 drawing, and check the casting surface condition.',
      states: { unknown: unknown() }
    },
    'din-ggg40': {
      family: 'Ductile cast iron',
      keywords: ['nodular iron', 'spheroidal graphite cast iron'],
      note: 'Check the full DIN 1693 grade and suffix on the drawing or material certificate and record the surface condition.',
      states: { unknown: unknown() }
    },
    al6061: {
      family: 'Wrought aluminium alloy',
      keywords: ['aluminum alloy', 'wrought aluminum'],
      note: 'Check the aluminium temper on the material certificate. Choose T6 to view the Nine9 catalogue case.',
      states: {
        t6: {
          label: 'T6',
          note: 'The AL6061T6 example in the catalogue uses this temper.',
          tools: helixTools('pp. 125–126')
        },
        t651: { label: 'T651', note: 'Record T651 from the material certificate for matching against product data.' },
        unknown: unknown('If the drawing only shows 6061, check the certificate for T6, T651 or another temper.')
      }
    },
    al7075: {
      family: 'Wrought aluminium alloy',
      keywords: ['aluminum alloy', 'wrought aluminum'],
      note: 'Search using the full 7075 material designation, including the temper when known.',
      states: {
        t6: { label: 'T6', note: 'Record the T6 temper from the material certificate when checking product data.' },
        t651: { label: 'T651', note: 'Record the T651 temper from the material certificate when checking product data.' },
        unknown: unknown('If you only know the 7075 grade, check the temper designation.')
      }
    },
    adc12: {
      family: 'Die-cast aluminium alloy',
      keywords: ['die cast aluminum', 'aluminium casting alloy'],
      note: 'ADC12 has its own listing. Record whether the area to be machined has a cast surface.',
      states: {
        'as-cast': { label: 'As cast', note: 'Check whether the surface is as cast or has already been machined.' },
        unknown: unknown()
      }
    },
    c1100: {
      family: 'Copper',
      keywords: ['pure copper', 'electrolytic tough-pitch copper'],
      note: 'Check the complete temper suffix on the material certificate. The catalogue includes a C1100 helical milling case.',
      states: {
        reference: reference('Use the C1100 case to start with the copper group, then select for the actual workpiece.', 'p. 125'),
        unknown: unknown()
      }
    },
    c3604: {
      family: 'Free-machining brass',
      keywords: ['free-cutting brass', 'copper-zinc alloy'],
      note: 'Use the brass listing when checking product matches for this grade.',
      states: { unknown: unknown() }
    },
    ti64: {
      family: 'Titanium alloy',
      keywords: ['titanium 6-4', 'titanium aluminium vanadium alloy'],
      note: 'The helical milling catalogue case uses the designation TiAl6V4. Check the material certificate for the actual condition.',
      states: {
        reference: reference('Start with the titanium group, then check hole diameter, depth and the coolant method.', 'p. 125'),
        unknown: unknown()
      }
    },
    'inconel-718': {
      family: 'Nickel-based superalloy',
      keywords: ['nickel superalloy', 'nickel-chromium alloy'],
      note: 'Search by grade and check the heat-treatment condition. The catalogue includes a helical milling case.',
      states: {
        reference: reference('Start with the nickel alloy group, then check the workpiece condition. The case uses through-tool coolant.', 'p. 125'),
        aged: { label: 'Aged', note: 'Record the ageing treatment and measured hardness when checking product requirements.' },
        unknown: unknown()
      }
    },
    'skd61-hardened': {
      family: 'Hardened hot-work tool steel',
      keywords: ['hardened hot work die steel', 'Rockwell C'],
      note: 'Record the measured HRC at the machining location and check each product’s stated hardness range.',
      states: {
        lt50: {
          label: 'Hardened, below 50 HRC',
          note: 'Both Nine9 drilling series list SKD61 under hardened steel for hardness below 50 HRC.'
        },
        gte50: {
          label: '50 HRC or higher',
          note: 'Consult product data that explicitly covers the measured hardness and workpiece condition.'
        },
        unknown: unknown('If the workpiece is hardened, measure HRC at the machining location.')
      }
    },
    'd2-hardened': {
      family: 'Hardened cold-work tool steel',
      keywords: ['hardened cold work die steel', 'Rockwell C'],
      note: 'When searching for D2, choose the entry that matches whether the workpiece has been hardened.',
      states: {
        hardened: {
          label: 'Hardened, hardness known',
          note: 'Use measured HRC, the machining location and tool conditions when checking product data.'
        },
        unknown: unknown('If you only know the D2 grade, ask the material supplier for heat treatment and measured hardness.')
      }
    },
    'suj2-hardened': {
      family: 'Hardened bearing steel',
      keywords: ['rolling bearing steel', 'Rockwell C'],
      note: 'Get the hardness at the machining location and the workpiece condition before checking tool data.',
      states: {
        hardened: {
          label: 'Hardened, hardness known',
          note: 'Record the measured hardness and measurement location when checking product matches.'
        },
        unknown: unknown()
      }
    },
    pom: {
      family: 'Polyoxymethylene',
      keywords: ['acetal plastic', 'acetal resin'],
      note: 'Use the supplier specification to check whether the material is POM-H homopolymer or POM-C copolymer and record any fillers.',
      states: {
        unknown: unknown('Confirm the supplier grade, POM type and filler.'),
        homopolymer: { label: 'POM-H (homopolymer)', note: 'Provide the complete supplier grade and any fillers.' },
        copolymer: { label: 'POM-C (copolymer)', note: 'Provide the complete supplier grade and any fillers.' }
      }
    },
    peek: {
      family: 'Polyether ether ketone',
      keywords: ['PEEK plastic', 'fibre-reinforced PEEK', 'fiber-reinforced PEEK'],
      note: 'Check the supplier grade for whether the PEEK is unfilled or filled. Record the filler type and proportion.',
      states: {
        unknown: unknown('Confirm the supplier grade and filler specification.'),
        unfilled: { label: 'Unfilled', note: 'Provide the complete supplier grade to check product requirements.' },
        filled: {
          label: 'Filled or fibre-reinforced',
          note: 'Provide the type and proportion of glass fibre, carbon fibre or any other filler.'
        }
      }
    }
  };

  window.Nine9MaterialsEnglish = { groups, materials, products };
})();
