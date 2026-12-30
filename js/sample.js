/* Optional demo data (completely fictional) so you can explore every screen. All sample ids start with "s_". */
(function () {
  'use strict';
  const M = window.MFV;
  const P = 's_';

  function dayOffset(n) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return M.isoOf(d); }
  function monthsAgo(n, day) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - n); d.setDate(day); return M.isoOf(d); }
  function addMonths(iso, n) { const d = M.parseISO(iso); d.setMonth(d.getMonth() + n); return M.isoOf(d); }
  function seeded(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

  function build() {
    const C = M.C.colors;
    const kidDob = monthsAgo(38, 14);
    const person = (id, o) => ({ id: P + id, avatar: null, skills: [], hobbies: [], languages: [], achievements: [], health: {}, createdAt: new Date().toISOString(), ...o });
    const people = [
      person('gf', { name: 'Dattatray Mohite', relation: 'Grandfather', gender: 'M', dob: '1956-03-12', birthplace: 'Satara', color: C[2], core: true, fatherId: P + 'ggf', motherId: P + 'ggm', spouseId: P + 'gm', marriageDate: '1981-05-20', phone: '+91 90000 00001', occupation: 'Retired school teacher', education: 'B.A., B.Ed.', hobbies: ['Gardening', 'Bhajan', 'Chess'], languages: ['Marathi', 'Hindi'], skills: ['Teaching', 'Storytelling'], bio: 'Sample profile. Loves telling stories of the old village and tending the tulsi garden.', health: { bloodGroup: 'B+', conditions: 'Mild hypertension', medications: 'Amlodipine 5mg (morning)', doctor: 'Dr. Patil', doctorPhone: '+91 90000 11111' }, emergencyName: 'Anil Mohite', emergencyPhone: '+91 90000 00003', achievements: [{ id: P + 'a1', year: '2014', title: 'Best Teacher Award', desc: 'Awarded by the district education board.' }] }),
      person('gm', { name: 'Kamal Mohite', relation: 'Grandmother', gender: 'F', dob: '1960-08-02', birthplace: 'Karad', color: C[1], core: true, spouseId: P + 'gf', marriageDate: '1981-05-20', occupation: 'Homemaker', hobbies: ['Cooking', 'Rangoli'], languages: ['Marathi', 'Hindi'], skills: ['Traditional recipes', 'Embroidery'], bio: 'Sample profile. Keeper of the family recipes.', health: { bloodGroup: 'O+', allergies: 'Penicillin', conditions: 'Type 2 diabetes (diet-controlled)', doctor: 'Dr. Patil', doctorPhone: '+91 90000 11111' }, emergencyName: 'Sunita Mohite', emergencyPhone: '+91 90000 00004' }),
      person('fa', { name: 'Anil Mohite', relation: 'Father', gender: 'M', dob: '1984-11-23', birthplace: 'Pune', color: C[0], core: true, fatherId: P + 'gf', motherId: P + 'gm', spouseId: P + 'mo', marriageDate: '2012-12-09', phone: '+91 90000 00003', email: 'sample.father@example.com', address: 'Sample Society, Pune, Maharashtra', occupation: 'Software Engineer', workplace: 'Sample Tech Pvt Ltd', education: 'B.E. Computer Engineering', skills: ['Programming', 'Project planning', 'Photography'], hobbies: ['Cricket', 'Trekking'], languages: ['Marathi', 'Hindi', 'English'], bio: 'Sample profile. Keeps the family organised (and the Wi-Fi running).', health: { bloodGroup: 'A+', conditions: '', doctor: 'Dr. Kulkarni', insurance: 'Sample Family Floater', insurancePolicy: 'SFF-100200300' }, emergencyName: 'Sunita Mohite', emergencyPhone: '+91 90000 00004', achievements: [{ id: P + 'a2', year: '2019', title: 'Employee of the Year', desc: '' }, { id: P + 'a3', year: '2016', title: 'Completed Sahyadri 100 km trek', desc: '' }] }),
      person('mo', { name: 'Sunita Mohite', relation: 'Mother', gender: 'F', dob: '1987-06-17', birthplace: 'Kolhapur', color: C[3], core: true, fatherId: P + 'mgf', motherId: P + 'mgm', spouseId: P + 'fa', marriageDate: '2012-12-09', phone: '+91 90000 00004', email: 'sample.mother@example.com', address: 'Sample Society, Pune, Maharashtra', occupation: 'Chartered Accountant', workplace: 'Sample & Associates', education: 'B.Com., CA', skills: ['Accounting', 'Tax planning', 'Painting'], hobbies: ['Painting', 'Classical music'], languages: ['Marathi', 'Hindi', 'English'], bio: 'Sample profile. Manages the family budget with a smile.', health: { bloodGroup: 'B+', allergies: 'Dust', doctor: 'Dr. Deshmukh', insurance: 'Sample Family Floater', insurancePolicy: 'SFF-100200300' }, emergencyName: 'Anil Mohite', emergencyPhone: '+91 90000 00003', achievements: [{ id: P + 'a4', year: '2011', title: 'Qualified Chartered Accountant', desc: 'All India rank in the top 100.' }] }),
      person('kid', { name: 'Anaya Mohite', relation: 'Daughter', gender: 'F', dob: kidDob, birthplace: 'Pune', color: C[4], core: true, isChild: true, fatherId: P + 'fa', motherId: P + 'mo', hobbies: ['Drawing', 'Dancing', 'Story time'], languages: ['Marathi', 'English'], skills: ['Counting to 20', 'Sings rhymes'], bio: 'Sample profile. The sunshine of the house!', health: { bloodGroup: 'A+', allergies: 'None known', doctor: 'Dr. Joshi (Paediatrician)', doctorPhone: '+91 90000 22222' }, emergencyName: 'Anil Mohite', emergencyPhone: '+91 90000 00003' }),
      // relatives (tree only)
      person('ggf', { name: 'Ganpat Mohite', relation: 'Great-grandfather', gender: 'M', dob: '1928-01-05', dod: '1998-09-14', core: false, spouseId: P + 'ggm', birthplace: 'Satara', bio: 'Sample entry.' }),
      person('ggm', { name: 'Janabai Mohite', relation: 'Great-grandmother', gender: 'F', dob: '1932-04-21', dod: '2010-02-03', core: false, spouseId: P + 'ggf' }),
      person('unc', { name: 'Suresh Mohite', relation: 'Uncle (Kaka)', gender: 'M', dob: '1960-10-10', core: false, fatherId: P + 'ggf', motherId: P + 'ggm', spouseId: P + 'aunt' }),
      person('aunt', { name: 'Meena Mohite', relation: 'Aunt (Kaki)', gender: 'F', dob: '1964-02-14', core: false, spouseId: P + 'unc' }),
      person('cous', { name: 'Rohan Mohite', relation: 'Cousin', gender: 'M', dob: '1990-07-07', core: false, fatherId: P + 'unc', motherId: P + 'aunt' }),
      person('mgf', { name: 'Madhukar Jadhav', relation: 'Maternal grandfather', gender: 'M', dob: '1958-12-01', core: false, spouseId: P + 'mgm' }),
      person('mgm', { name: 'Shobha Jadhav', relation: 'Maternal grandmother', gender: 'F', dob: '1962-09-09', core: false, spouseId: P + 'mgf' })
    ];

    const doc = (id, memberId, category, title, o) => ({ id: P + id, memberId: P + memberId, category, title, files: [], createdAt: new Date().toISOString(), ...o });
    const documents = [
      doc('d1', 'fa', 'identity', 'Aadhaar Card', { number: '1234 5678 9012', issued: '2015-06-01', notes: 'Sample record - number is fake.' }),
      doc('d2', 'fa', 'identity', 'PAN Card', { number: 'ABCDE1234F' }),
      doc('d3', 'fa', 'identity', 'Passport', { number: 'P1234567', issued: '2016-02-10', expiry: dayOffset(42), notes: 'Renewal due soon (sample alert).' }),
      doc('d4', 'mo', 'education', 'CA Final Certificate', { issued: '2011-07-15' }),
      doc('d5', 'fa', 'insurance', 'Family Health Insurance', { number: 'SFF-100200300', issued: monthsAgo(9, 1), expiry: dayOffset(118), notes: 'Family floater - sum insured 10 lakh.' }),
      doc('d6', 'kid', 'identity', 'Birth Certificate', { number: 'BC-2023-0001', issued: kidDob }),
      doc('d7', 'kid', 'education', 'Playschool Admission Receipt', { issued: monthsAgo(6, 3) }),
      doc('d8', 'gf', 'property', 'Land 7/12 Extract', { notes: 'Ancestral land, Satara. Keep the original safe.' }),
      doc('d9', 'gf', 'financial', 'Pension Passbook', { number: 'PEN-445566' })
    ];

    const rec = (id, memberId, type, date, title, o) => ({ id: P + id, memberId: P + memberId, type, date, title, files: [], createdAt: new Date().toISOString(), ...o });
    const records = [
      rec('r1', 'kid', 'Vaccination', monthsAgo(1, 20), 'MMR booster', { doctor: 'Dr. Joshi', facility: 'Sample Children\'s Clinic', notes: 'No reaction. Next dose reminder set.', nextVisit: dayOffset(21) }),
      rec('r2', 'kid', 'Doctor visit', monthsAgo(4, 8), 'Seasonal cold & cough', { doctor: 'Dr. Joshi', facility: 'Sample Children\'s Clinic', notes: 'Prescribed syrup for 5 days.' }),
      rec('r3', 'fa', 'Lab report', monthsAgo(2, 12), 'Annual health check-up', { doctor: 'Dr. Kulkarni', facility: 'Sample Diagnostics', notes: 'All parameters normal. Vitamin D slightly low.' }),
      rec('r4', 'mo', 'Doctor visit', monthsAgo(3, 25), 'Dental cleaning', { doctor: 'Dr. Shah', facility: 'Smile Dental Care' }),
      rec('r5', 'gf', 'Check-up / Vitals', monthsAgo(1, 5), 'Blood pressure review', { doctor: 'Dr. Patil', notes: 'BP 128/82. Continue medication.', nextVisit: dayOffset(9) })
    ];

    const ms = (id, months, cat, title, description) => ({ id: P + id, memberId: P + 'kid', date: addMonths(kidDob, months), category: cat, title, description, photo: null, createdAt: new Date().toISOString() });
    const milestones = [
      ms('m0', 0, 'birth', 'Welcome to the world, Anaya!', 'Born at 3.1 kg. Our hearts grew a size bigger.'),
      ms('m1', 1, 'festival', 'Naming ceremony (Namkaran)', 'Family and friends gathered to welcome her.'),
      ms('m2', 2, 'first', 'First social smile', 'A big toothless grin for Aaji.'),
      ms('m3', 6, 'festival', 'Annaprashan', 'First taste of rice and kheer.'),
      ms('m4', 11, 'first', 'First steps', 'Three wobbly steps from the sofa to Papa.'),
      ms('m5', 12, 'birthday', 'First birthday', 'Cake, balloons and a lot of giggles.'),
      ms('m6', 13, 'first', 'First word: "Aai"', 'Mummy melted.'),
      ms('m7', 30, 'school', 'First day at playschool', 'Waved goodbye bravely. Cried only a little.'),
      ms('m8', 36, 'birthday', 'Third birthday', 'Princess-themed party with cousins.')
    ];
    const gm = [[0, 50, 3.1], [3, 60, 6.0], [6, 67, 7.6], [9, 72, 8.8], [12, 76, 9.6], [18, 82, 11.0], [24, 87, 12.2], [30, 92, 13.4], [36, 96, 14.5]];
    const growth = gm.map((g, i) => ({ id: P + 'g' + i, memberId: P + 'kid', date: addMonths(kidDob, g[0]), height: g[1], weight: g[2], note: '' }));

    // finance: last 6 months
    const rnd = seeded(7);
    const txns = [];
    const tx = (type, month, day, category, amount, note, who) => txns.push({ id: P + 't' + txns.length, type, date: monthsAgo(month, day), category, amount: Math.round(amount), note: note || '', who: who || '', createdAt: new Date().toISOString() });
    for (let m = 5; m >= 0; m--) {
      tx('income', m, 1, 'Salary', 95000 + rnd() * 2000, 'Monthly salary', P + 'fa');
      tx('income', m, 2, 'Salary', 62000, 'Monthly salary', P + 'mo');
      tx('income', m, 5, 'Rent received', 14000, 'Flat rent', '');
      tx('expense', m, 2, 'Rent / EMI', 28500, 'Home loan EMI', '');
      tx('expense', m, 4, 'Groceries', 7000 + rnd() * 2500, 'Monthly grocery run', '');
      tx('expense', m, 18, 'Groceries', 4500 + rnd() * 2000, 'Vegetables & fruits', '');
      tx('expense', m, 7, 'Utilities', 3800 + rnd() * 1800, 'Electricity, gas, internet', '');
      tx('expense', m, 5, 'Education', 7500, 'Playschool fees', P + 'kid');
      tx('expense', m, 12, 'Healthcare', 600 + rnd() * 3500, 'Medicines / clinic', '');
      tx('expense', m, 9, 'Transport & Fuel', 4200 + rnd() * 1800, 'Petrol, auto', '');
      tx('expense', m, 15, 'Dining & Fun', 2500 + rnd() * 3500, 'Eating out, movies', '');
      tx('expense', m, 21, 'Shopping', 1500 + rnd() * 6000, 'Clothes & home items', '');
      tx('expense', m, 10, 'Insurance', 3200, 'Term + health premium', '');
      if (m % 3 === 0) tx('expense', m, 24, 'Gifts & Donations', 2000 + rnd() * 3000, 'Festival & gifts', '');
      tx('saving', m, 6, 'SIP / Mutual Funds', 15000, 'Monthly SIP', P + 'fa');
      tx('saving', m, 6, 'Child education fund', 5000, 'Anaya\'s education fund', P + 'kid');
      tx('saving', m, 8, 'FD / RD', 8000, 'Recurring deposit', '');
    }
    const goals = [
      { id: P + 'gl1', name: 'Emergency fund (6 months)', icon: '🆘', target: 300000, saved: 135000, deadline: '' },
      { id: P + 'gl2', name: 'Anaya\'s education', icon: '🎓', target: 1000000, saved: 210000, deadline: '2038-06-01' },
      { id: P + 'gl3', name: 'Family trip to Kerala', icon: '✈️', target: 150000, saved: 52000, deadline: dayOffset(240) }
    ];

    const legacy = {
      motto: 'Family first, always.',
      story: 'This is sample text - replace it with your own story.\n\nOur family began in a small village where one family worked the land and helped every neighbour. Over the generations we moved to towns and cities, but the values stayed: respect for elders, honesty in work, and a full table for every guest.',
      facts: { origin: 'Maharashtra (sample)', nativePlace: 'Satara district (sample)', kuldaivat: 'Khandoba (sample)', gotra: '', surnameNote: '' },
      timeline: [
        { id: P + 'l1', year: '1928', title: 'Ganpat Mohite born in the village', desc: 'The start of our recorded family story (sample).' },
        { id: P + 'l2', year: '1981', title: 'Dattatray & Kamal married', desc: '' },
        { id: P + 'l3', year: '2012', title: 'Anil & Sunita married', desc: 'Two families became one.' },
        { id: P + 'l4', year: String(new Date().getFullYear() - 3), title: 'Anaya joins the family', desc: 'A new generation!' }
      ],
      traditions: [
        { id: P + 'tr1', title: 'Ganesh Chaturthi at home', desc: 'The whole family gathers for aarti and modak.', emoji: '🪔' },
        { id: P + 'tr2', title: 'Gudi Padwa new year', desc: 'Raising the gudi and sharing shrikhand-puri.', emoji: '🎏' },
        { id: P + 'tr3', title: 'Sunday family lunch', desc: 'Everyone cooks together and eats together.', emoji: '🍛' }
      ],
      values: [
        { id: P + 'v1', title: 'Respect for elders', desc: 'Their blessings come first.', emoji: '🙏' },
        { id: P + 'v2', title: 'Education & curiosity', desc: 'Learning never ends.', emoji: '📚' },
        { id: P + 'v3', title: 'Helping others', desc: 'Our door is always open.', emoji: '🤝' }
      ],
      heirlooms: [{ id: P + 'h1', title: 'Grandmother\'s brass lamp', desc: 'Lit every evening for four generations.', emoji: '🪔' }]
    };

    const events = [
      { id: P + 'e1', title: 'Family get-together at the village', date: dayOffset(26), repeat: 'yearly', memberId: '', notes: 'Book train tickets 2 months early.' },
      { id: P + 'e2', title: 'Car service due', date: dayOffset(14), repeat: 'none', memberId: '', notes: '' }
    ];

    return { people, documents, records, milestones, growth, finance: { txns, goals, budget: 82000 }, legacy, events };
  }

  M.sample = {
    hasSample() { return M.store.db.people.some((p) => p.id.startsWith(P)); },
    load() {
      if (M.sample.hasSample()) return; // never load the sample twice
      const s = build();
      const d = M.store.db;
      ['people', 'documents', 'records', 'milestones', 'growth', 'events'].forEach((k) => d[k].push(...s[k]));
      d.finance.txns.push(...s.finance.txns);
      d.finance.goals.push(...s.finance.goals);
      if (!d.finance.budget) d.finance.budget = s.finance.budget;
      const l = d.legacy;
      if (!l.motto) l.motto = s.legacy.motto;
      if (!l.story) l.story = s.legacy.story;
      if (!Object.values(l.facts).some(Boolean)) l.facts = s.legacy.facts;
      ['timeline', 'traditions', 'values', 'heirlooms'].forEach((k) => l[k].push(...s.legacy[k]));
      M.store.commit();
    },
    clear() {
      const d = M.store.db;
      const not = (x) => !String(x.id).startsWith(P);
      ['people', 'documents', 'records', 'milestones', 'photos', 'growth', 'events'].forEach((k) => { d[k] = d[k].filter(not); });
      d.finance.txns = d.finance.txns.filter(not);
      d.finance.goals = d.finance.goals.filter(not);
      ['timeline', 'traditions', 'values', 'heirlooms'].forEach((k) => { d.legacy[k] = d.legacy[k].filter(not); });
      if (d.legacy.motto === 'Family first, always.') d.legacy.motto = '';
      if (d.legacy.story.startsWith('This is sample text')) d.legacy.story = '';
      if (d.legacy.facts.nativePlace === 'Satara district (sample)') d.legacy.facts = {};
      M.store.commit();
    }
  };
})();
