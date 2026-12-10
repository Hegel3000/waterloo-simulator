/* Waterloo, 18 June 1815 — sector-based battle model.
   Coordinates in km: origin at Wellington's elm (Brussels road x Ohain road), +x east, +y north. */
(function (G) {
'use strict';
const T0 = 540, T1 = 1290, DT = 5, NS = (T1 - T0) / DT;
const hm = t => { t = Math.round(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

const PL = {
  elm: [0.04, 0.02], lhs: [-0.03, -0.28], hou: [-1.1, -0.55], pap: [1.95, -0.32], lah: [2.18, -0.16], smo: [2.45, -0.46],
  fri: [2.75, -0.8], msj: [-0.03, 0.78], msjv: [0.02, 1.38], bel: [0.12, -1.55], ros: [0.18, -2.42], pla: [1.55, -2.12],
  bdp: [3.3, -1.6], lasne: [4.6, -1.42], csl: [5.3, -0.35], ohain: [3.4, 1.3], bra: [-2.6, 0.38], merbe: [-1.55, 0.6],
  mar: [3.2, -3.22], gb: [0.55, -0.86], cail: [0.32, -3.3], sand: [0.1, -0.24], dec: [0.22, -1.98]
};

// d = positions of the side holding the sector; a = positions of the side attacking it
const SECT = {
  HOU: { n: 'Hougoumont', strong: 1, cover: 3.3, artA: 12, artF: 14, rally: [-1.0, -1.22],
    d: [[-1.1, -0.55], [-1.0, -0.5], [-1.2, -0.48], [-0.96, -0.41]],
    a: [[-1.15, -0.76], [-1.37, -0.62], [-0.9, -0.71], [-1.27, -0.88], [-0.84, -0.57], [-1.02, -0.88]] },
  CR: { n: 'Allied right-centre', ridge: 1, cover: 1.3, artA: 46, artF: 26, rally: [-0.45, -1.08],
    d: [[-0.74, 0.13], [-0.54, 0.12], [-0.34, 0.1], [-0.15, 0.08], [-0.94, 0.16], [-0.44, 0.3], [-0.66, 0.31], [-0.24, 0.28], [-0.86, 0.33], [-1.1, 0.2]],
    a: [[-0.55, -0.18], [-0.35, -0.16], [-0.75, -0.14], [-0.45, -0.31], [-0.65, -0.31], [-0.24, -0.29], [-0.86, -0.27], [-0.5, -0.43]] },
  LHS: { n: 'La Haye Sainte', strong: 1, cover: 2.4, artA: 12, artF: 10, rally: [0.22, -1.02],
    d: [[-0.03, -0.28], [0.04, -0.23]], a: [[0.07, -0.43], [-0.13, -0.41], [0.15, -0.31], [-0.16, -0.26]] },
  CL: { n: 'Allied left-centre', ridge: 1, cover: 1.25, artA: 30, artF: 20, rally: [0.72, -1.06],
    d: [[0.3, 0.11], [0.55, 0.09], [0.8, 0.13], [1.04, 0.17], [0.43, 0.27], [0.72, 0.29], [0.95, 0.31]],
    a: [[0.4, -0.1], [0.66, -0.09], [0.92, -0.07], [0.52, -0.24], [0.8, -0.22], [0.28, -0.22]] },
  LEFT: { n: 'Papelotte & La Haie', strong: 1, cover: 1.7, artA: 6, artF: 8, rally: [1.5, -1.0],
    d: [[1.95, -0.32], [2.17, -0.18], [2.45, -0.46], [1.78, -0.14], [2.3, 0.02]],
    a: [[1.75, -0.56], [2.08, -0.62], [2.36, -0.72]] },
  PLA: { n: 'Plancenoit', strong: 1, cover: 1.32, artA: 0, artF: 24, rally: [1.05, -2.1],
    Fd: [[1.55, -2.12], [1.4, -1.82], [1.27, -1.56], [1.66, -2.34], [1.45, -2.28], [1.2, -1.8]],
    Pa: [[2.1, -1.97], [2.22, -1.63], [2.02, -2.4], [2.44, -1.33], [2.34, -2.64], [2.62, -1.92]],
    Pd: [[1.56, -2.12], [1.72, -1.92], [1.62, -2.32], [1.9, -2.0], [1.85, -1.7], [1.9, -2.4]],
    Fa: [[1.18, -2.16], [1.27, -1.9], [1.3, -2.42], [1.08, -1.98], [1.12, -2.3]],
    g: [[2.36, -2.56], [2.62, -2.26], [2.5, -2.8]] }
};
const RIDGE = ['CR', 'CL'];

const ROUTE = {
  bulow: [[6.4, -0.3], [5.3, -0.35], [4.6, -1.3], [3.45, -1.55]],
  pirch: [[6.4, -0.62], [5.3, -0.5], [4.6, -1.45], [3.6, -1.95]],
  zieten: [[6.4, 1.75], [3.4, 1.3], [2.75, 0.32]],
  zaway: [[6.4, 1.75], [3.4, 1.3], [3.3, -0.85]],
  grouchy: [[6.4, -3.75], [4.4, -3.5], [3.2, -3.2], [2.55, -2.82]],
  hal: [[-3.9, 0.45], [-2.6, 0.42], [-1.95, 0.88]]
};

// id, name, side, nationality, type (i inf, c cav, g garrison, a artillery), men (guns), quality, start cohesion, home, initial sector/role
const OOB = [
  ['jer', 'Jérôme · 6th Div. (Bauduin)', 'F', 'fr', 'i', 3200, 1.0, 1, [-1.05, -1.28]],
  ['jer2', 'Jérôme · 6th Div. (Soye)', 'F', 'fr', 'i', 3300, 1.0, 1, [-0.86, -1.37]],
  ['foy1', 'Foy · 9th Div. (Gauthier)', 'F', 'fr', 'i', 2400, 1.05, 1, [-0.66, -1.3]],
  ['foy2', 'Foy · 9th Div. (Jamin)', 'F', 'fr', 'i', 2400, 1.05, 1, [-0.5, -1.41]],
  ['bac', 'Bachelu · 5th Div.', 'F', 'fr', 'i', 4100, 1.0, 0.9, [-0.28, -1.3]],
  ['pir', 'Piré · 2nd Cav. Div.', 'F', 'fr', 'c', 1700, 1.0, 1, [-1.92, -1.5]],
  ['qui2', 'Quiot · 1st Div. (Charlet)', 'F', 'fr', 'i', 2100, 1.0, 1, [0.1, -1.3]],
  ['qui1', 'Quiot · 1st Div. (Bourgeois)', 'F', 'fr', 'i', 2100, 1.0, 1, [0.26, -1.22]],
  ['don', 'Donzelot · 2nd Div.', 'F', 'fr', 'i', 5100, 1.0, 1, [0.55, -1.22]],
  ['mar', 'Marcognet · 3rd Div.', 'F', 'fr', 'i', 3900, 1.0, 1, [0.88, -1.22]],
  ['dur', 'Durutte · 4th Div.', 'F', 'fr', 'i', 3800, 0.95, 1, [1.25, -1.18]],
  ['jac', 'Jacquinot · 1st Cav. Div.', 'F', 'fr', 'c', 1500, 1.05, 1, [1.62, -1.3]],
  ['sim', 'Lobau · Simmer’s 19th Div.', 'F', 'fr', 'i', 4000, 1.05, 1, [0.15, -1.86]],
  ['jea', 'Lobau · Jeanin’s 20th Div.', 'F', 'fr', 'i', 3000, 1.0, 1, [0.43, -1.9]],
  ['dom', 'Domon & Subervie · light cav.', 'F', 'fr', 'c', 2500, 1.0, 1, [0.76, -1.8]],
  ['mil', 'Milhaud · IV Cav. Corps (cuirassiers)', 'F', 'fr', 'c', 2900, 1.15, 1, [0.45, -1.63]],
  ['kel', 'Kellermann · III Cav. Corps', 'F', 'fr', 'c', 3400, 1.1, 0.95, [-0.55, -1.72]],
  ['lef', 'Lefebvre-Desnouettes · Guard light cav.', 'F', 'gd', 'c', 2800, 1.15, 1, [-0.3, -1.95]],
  ['guy', 'Guyot · Guard heavy cav.', 'F', 'gd', 'c', 2000, 1.2, 1, [-0.08, -2.02]],
  ['yg', 'Duhesme · Young Guard', 'F', 'gd', 'i', 4200, 1.1, 1, [0.43, -2.25]],
  ['mg', 'Friant & Morand · Middle Guard', 'F', 'gd', 'i', 4500, 1.25, 1, [-0.05, -2.16]],
  ['og1', 'Old Guard · 1/2nd Grenadiers & Chasseurs', 'F', 'gd', 'i', 1100, 1.35, 1, [0.26, -2.3]],
  ['og', 'Old Guard · Grenadiers & Chasseurs', 'F', 'gd', 'i', 3900, 1.35, 1, [0.12, -2.4]],
  ['gb', 'Grand Battery · 80 guns', 'F', 'fr', 'a', 80, 1, 1, [0.42, -1.42]],
  ['gcv', 'Exelmans & Pajol · cavalry', 'F', 'fr', 'c', 4500, 1.05, 1, null, 'off'],
  ['gge', 'Gérard · IV Corps', 'F', 'fr', 'i', 12000, 1.05, 1, null, 'off'],

  ['hou', 'Hougoumont garrison (Guards light coys, Nassau, Hanoverians)', 'A', 'br', 'g', 1500, 1.15, 1, PL.hou, 'HOU'],
  ['byn', 'Byng · 2nd Guards Bde', 'A', 'br', 'i', 2000, 1.25, 1, [-0.98, 0.24]],
  ['mit', 'Mitchell · 4th Bde', 'A', 'br', 'i', 1800, 1.0, 1, [-1.32, 0.24], 'CR'],
  ['mai', 'Maitland · 1st Guards Bde', 'A', 'br', 'i', 1950, 1.25, 1, [-0.72, 0.15], 'CR'],
  ['chk', 'C. Halkett · 5th Bde', 'A', 'br', 'i', 2200, 1.0, 0.85, [-0.52, 0.13], 'CR'],
  ['kie', 'Kielmansegge · 1st Hanoverian Bde', 'A', 'ha', 'i', 3000, 0.95, 0.85, [-0.32, 0.1], 'CR'],
  ['omp', 'Ompteda · 2nd KGL Bde', 'A', 'kgl', 'i', 1300, 1.15, 0.9, [-0.13, 0.08], 'CR'],
  ['bar', 'Baring · 2nd Light Bn KGL (La Haye Sainte)', 'A', 'kgl', 'g', 400, 1.25, 1, PL.lhs, 'LHS'],
  ['kru', 'Kruse · Nassau contingent', 'A', 'na', 'i', 2800, 0.85, 1, [-0.32, 0.42]],
  ['bru', 'Brunswick Corps (Olfermann)', 'A', 'bw', 'i', 4600, 0.9, 0.9, [-0.85, 0.62]],
  ['ada', 'Adam · 3rd Light Bde (52nd, 71st, 95th)', 'A', 'br', 'i', 2600, 1.2, 1, [-1.55, 0.5]],
  ['dup', 'Du Plat · 1st KGL Bde', 'A', 'kgl', 'i', 1700, 1.1, 1, [-1.38, 0.68]],
  ['hha', 'H. Halkett · 3rd Hanoverian Bde', 'A', 'ha', 'i', 2500, 0.85, 1, [-1.85, 0.52]],
  ['cha', 'Chassé · 3rd Netherlands Div.', 'A', 'nl', 'i', 6000, 0.85, 1, PL.bra],
  ['kem', 'Kempt · 8th Bde (Picton)', 'A', 'br', 'i', 2400, 1.15, 0.85, [0.3, 0.12], 'CL'],
  ['byl', 'Bylandt · 1st Netherlands Bde', 'A', 'nl', 'i', 2700, 0.75, 0.75, [0.47, 0.01], 'CL'],
  ['pac', 'Pack · 9th Bde (Picton)', 'A', 'br', 'i', 2000, 1.15, 0.8, [0.64, 0.12], 'CL'],
  ['bes', 'Best · 4th Hanoverian Bde', 'A', 'ha', 'i', 2500, 0.85, 0.9, [0.9, 0.15], 'CL'],
  ['vin', 'Vincke · 5th Hanoverian Bde', 'A', 'ha', 'i', 2400, 0.85, 1, [1.22, 0.22]],
  ['lam', 'Lambert · 10th Bde', 'A', 'br', 'i', 2200, 1.1, 0.9, [0.12, 0.82]],
  ['sxw', 'Saxe-Weimar · Nassau (Papelotte)', 'A', 'na', 'i', 3500, 0.9, 1, PL.pap, 'LEFT'],
  ['hcb', 'Somerset · Household Cavalry', 'A', 'br', 'c', 1350, 1.15, 1, [-0.22, 0.46]],
  ['ucb', 'Ponsonby · Union Brigade', 'A', 'br', 'c', 1300, 1.1, 1, [0.42, 0.46]],
  ['dor', 'Dörnberg, Grant & Arentsschildt · cavalry', 'A', 'br', 'c', 3600, 1.0, 1, [-0.76, 0.56]],
  ['nec', 'Netherlands & Brunswick cavalry', 'A', 'nl', 'c', 3500, 0.85, 1, [0.0, 0.96]],
  ['van', 'Vandeleur · 4th Cav. Bde', 'A', 'br', 'c', 1200, 1.05, 1, [1.46, 0.33]],
  ['viv', 'Vivian · 6th Cav. Bde', 'A', 'br', 'c', 1300, 1.05, 1, [1.8, 0.3]],
  ['hal1', 'Colville · Johnstone & Lyon (from Hal)', 'A', 'br', 'i', 5000, 1.0, 1, [-1.9, 0.9], 'hal'],
  ['hal2', 'Prince Frederik · Stedman & Anthing (from Hal)', 'A', 'nl', 'i', 10000, 0.8, 1, [-1.25, 1.02], 'hal'],

  ['b15', 'Bülow · 15th & 16th Bdes, reserve cav.', 'P', 'pr', 'i', 14000, 1.0, 1, null, 'off'],
  ['b13', 'Bülow · 13th & 14th Bdes', 'P', 'pr', 'i', 14000, 0.95, 1, null, 'off'],
  ['pi2', 'Pirch I · II Corps, leading brigades', 'P', 'pr', 'i', 10000, 0.9, 0.9, null, 'off'],
  ['z1', 'Zieten · Steinmetz’s 1st Bde, Röder’s cav.', 'P', 'pr', 'i', 6500, 1.0, 0.9, null, 'off'],
  ['z2', 'Zieten · I Corps main body', 'P', 'pr', 'i', 9000, 0.95, 0.9, null, 'off']
];

const LEVERS = [
  { id: 'start', g: 'French plan', n: 'Hour of the first attack', h: '1130', o: [['1130', '11:30, after the ground had dried a little'], ['0900', '09:00, as first ordered']],
    d: 'Napoleon had ordered an attack at nine; Drouot persuaded him to wait for the sodden ground to firm up for the guns. Every hour lost was an hour gained for Blücher.' },
  { id: 'hou', g: 'French plan', n: 'Hougoumont', h: 'esc', o: [['esc', 'Escalating assault'], ['mask', 'Masked by one brigade'], ['storm', 'Methodical storm, howitzers and sappers']],
    d: 'Meant as a diversion, the attack sucked in most of Reille’s corps. Masking it frees two divisions for the main assault; storming it properly risks more men for a better chance of taking it.' },
  { id: 'erlon', g: 'French plan', n: 'd’Erlon’s formation', h: 'col', o: [['col', 'Massed divisional columns'], ['mix', 'Battalion columns, ordre mixte']],
    d: 'I Corps attacked in unwieldy columns of battalions one behind another, 150-200 men wide. They could neither deploy their muskets nor form square when the British heavy cavalry struck.' },
  { id: 'lobau', g: 'French plan', n: 'Lobau’s VI Corps', h: 'east', o: [['east', 'Sent east at first sight of the Prussians'], ['main', 'Kept for the main attack']],
    d: 'At 13:00 Napoleon saw Bülow’s columns at Chapelle-Saint-Lambert and turned Lobau’s 7,000 men to face them, three hours before the Prussians attacked.' },
  { id: 'ney', g: 'French plan', n: 'The 16:00 assault', h: 'char', o: [['char', 'As the assault commander would'], ['cav', 'Cavalry alone'], ['comb', 'Cavalry, infantry and horse guns together'], ['hold', 'No mass cavalry attack']],
    d: 'Ney launched some 9,000 horsemen against unbroken squares without infantry or horse artillery in close support. "As the commander would" lets the chosen general decide: Ney almost always charges alone, Davout almost never.' },
  { id: 'guard', g: 'French plan', n: 'The Imperial Guard', h: 'hist', o: [['hist', '19:30, against the right-centre'], ['early', 'At once, when La Haye Sainte falls'], ['hold', 'Withheld as a rearguard']],
    d: 'When La Haye Sainte fell around 18:30 Ney begged for infantry. "Des troupes? Où voulez-vous que j’en prenne?" The Guard went in an hour later, against a line Wellington had since reinforced.' },
  { id: 'wing', g: 'French command', n: 'Commander of the right wing', h: 'grouchy', o: [['grouchy', 'Grouchy'], ['davout', 'Davout'], ['suchet', 'Suchet'], ['soult', 'Soult'], ['gerard', 'Gérard'], ['vandamme', 'Vandamme']],
    d: 'With 33,000 men the wing followed the Prussians to Wavre. At Walhain around 11:30 Grouchy heard the guns; Gérard begged him to march to them. He kept to his orders.' },
  { id: 'orders', g: 'French command', n: 'Orders to the wing', h: 'wavre', o: [['wavre', 'Push on to Wavre; the commander decides'], ['guns', 'March to the guns at 11:30'], ['recall', 'Close on the main army at dawn']],
    d: 'Napoleon’s 10:00 dispatch still pointed Grouchy to Wavre. A dawn order to come west would have put the wing on the road six hours earlier.' },
  { id: 'cmd', g: 'French command', n: 'Commander of the assault', h: 'ney', o: [['ney', 'Ney'], ['davout', 'Davout'], ['soult', 'Soult'], ['suchet', 'Suchet']],
    d: 'Ney, called up only on 15 June, directed the attacks on Wellington. Davout was Minister of War in Paris, Suchet with the Army of the Alps.' },
  { id: 'staff', g: 'French command', n: 'Chief of staff', h: 'soult', o: [['soult', 'Soult: single couriers, vague orders'], ['berthier', 'Berthier: duplicated, precise orders']],
    d: 'Berthier died on 1 June 1815. Soult sent single officers with ambiguous orders; the 13:00 letter recalling Grouchy reached him around 17:00.' },
  { id: 'hal', g: 'Wellington', n: 'The 17,000 at Hal', h: 'hal', o: [['hal', 'Left at Hal and Tubize'], ['recall', 'Recalled at dawn, arrive mid-afternoon'], ['field', 'On the field from the start']],
    d: 'Fearing a sweep round his right towards Brussels, Wellington kept Prince Frederik’s corps and part of Colville’s division 15 km west. They never fired a shot.' },
  { id: 'slope', g: 'Wellington', n: 'Deployment', h: 'rev', o: [['rev', 'Behind the crest (reverse slope)'], ['fwd', 'On the forward slope']],
    d: 'Wellington kept most battalions just behind the ridge, lying down, out of sight of the French gunners. Bylandt’s brigade, left forward, was shredded by the Grand Battery.' },
  { id: 'lhsprep', g: 'Wellington', n: 'La Haye Sainte', h: 'hist', o: [['hist', '400 riflemen, barn gate burnt for firewood'], ['fort', 'Loopholed by pioneers, 1,000 men']],
    d: 'Baring’s 2nd Light Battalion KGL held the farm with no pioneers; the pioneers had been sent to Hougoumont, and the barn door had been burnt overnight.' },
  { id: 'wavrefire', g: 'Fortune', n: 'Fire in Wavre', h: 'yes', o: [['yes', 'Blocks Bülow’s column for two hours'], ['rnd', 'Toss-up'], ['no', 'No fire']],
    d: 'A house fire in Wavre’s main street held up IV Corps, already starting from furthest away, on its march to the field.' },
  { id: 'zieten', g: 'Fortune', n: 'Zieten’s I Corps', h: 'hist', o: [['hist', 'Müffling persuades him to join Wellington'], ['rnd', 'Toss-up'], ['away', 'Turns towards Plancenoit instead'], ['early', 'Arrives 45 minutes sooner']],
    d: 'Around 18:30 Zieten, told Wellington was retreating, turned south towards Bülow; Müffling rode after him and brought him to Papelotte, freeing Vivian and Vandeleur for the centre.' },
  { id: 'gate', g: 'Fortune', n: 'North gate of Hougoumont', h: 'shut', o: [['shut', 'Macdonell forces it shut'], ['rnd', 'Toss-up (1 in 5 break in)'], ['open', 'Legros’ men break in']],
    d: 'Sous-lieutenant Legros axed open the north gate; some thirty Frenchmen got in before Macdonell and a handful of Guardsmen heaved it shut. All but a drummer boy were killed.' },
  { id: 'union', g: 'Fortune', n: 'Union Brigade after routing d’Erlon', h: 'over', o: [['over', 'Gallops on into the Grand Battery'], ['rnd', 'Toss-up (1 in 3 rally)'], ['rally', 'Rallies on the ridge']],
    d: 'Having broken I Corps and taken two eagles, the Royals, Greys and Inniskillings charged on into the guns and were cut up by lancers and cuirassiers. Ponsonby was killed.' },
  { id: 'ammo', g: 'Fortune', n: 'Rifle ammunition for La Haye Sainte', h: 'out', o: [['out', 'Never arrives'], ['rnd', 'Toss-up'], ['in', 'Reaches Baring']],
    d: 'Baring’s men carried Baker rifles; the right cartridges never came up. By 18:00 they were down to a few rounds a man and had to give up the farm.' },
  { id: 'duke', g: 'Fortune', n: 'Wellington himself', h: 'ok', o: [['ok', 'Unhurt all day'], ['rnd', 'A small risk every hour'], ['hit', 'Struck down at 17:00']],
    d: 'Wellington rode the line all day; most of his staff were killed or wounded around him. Uxbridge lost a leg beside him at the end.' },
  { id: 'ground', g: 'Fortune', n: 'The night of 17 June', h: 'wet', o: [['wet', 'Torrential rain'], ['dry', 'Dry']],
    d: 'A night of downpour left the ground so soft that roundshot buried itself instead of skipping through the ranks, and cavalry charged at a trot.' }
];
const HIST = {}; LEVERS.forEach(l => HIST[l.id] = l.h);

const CMDR = {
  grouchy: { n: 'Grouchy', ini: 0.08, off: 0, spd: 1.0, coord: 0.95, cav: 0.5, skill: 0.95 },
  davout: { n: 'Davout', ini: 0.85, off: 5, spd: 1.15, coord: 1.1, cav: 0.12, skill: 1.2 },
  suchet: { n: 'Suchet', ini: 0.6, off: 3, spd: 1.05, coord: 1.1, cav: 0.25, skill: 1.1 },
  soult: { n: 'Soult', ini: 0.45, off: 1, spd: 1.0, coord: 1.0, cav: 0.4, skill: 1.05 },
  gerard: { n: 'Gérard', ini: 0.9, off: 2, spd: 1.0, coord: 1.0, cav: 0.4, skill: 1.0 },
  vandamme: { n: 'Vandamme', ini: 0.55, off: 2, spd: 1.05, coord: 1.0, cav: 0.4, skill: 1.0 },
  ney: { n: 'Ney', coord: 0.85, cav: 0.9 }
};
const OUT = {
  CD: { n: 'Decisive Coalition victory', s: -2, d: 'The French army breaks and flees' },
  CV: { n: 'Coalition victory', s: -1, d: 'Napoleon must withdraw in the night' },
  IN: { n: 'Indecisive', s: 0, d: 'Both armies hold their ground at dusk' },
  FV: { n: 'French victory', s: 1, d: 'Wellington falls back on Brussels' },
  FD: { n: 'Decisive French victory', s: 2, d: 'Wellington’s line is broken and routed' }
};

const hyp = (a, b) => Math.sqrt(a * a + b * b);
function mkRng(seed) { let s = (Math.abs(seed | 0) * 7919 + 13) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const K = 0.0105, GTH = 0.61, MTH = 0.55, PTH = 1.6;

function run(p0, o) {
  o = o || {};
  const p = Object.assign({}, HIST, p0 || {});
  const det = !!o.det, R = det ? null : mkRng(o.seed || 1), rec = !!o.frames;
  const rnd = () => det ? 0.5 : R();
  const chance = pr => det ? pr >= 0.5 : R() < pr;
  const jit = a => det ? 0 : (R() * 2 - 1) * a;
  const noise = sd => det ? 1 : Math.exp(((R() + R() + R()) - 1.5) * sd * 1.6);
  const cmd = CMDR[p.cmd], wing = CMDR[p.wing];
  const d = p.start === '0900' ? -150 : 0;
  const wet = p.ground === 'wet';
  const mudArt = t => !wet ? 1 : t < 660 ? 0.55 : t < 840 ? 0.55 + 0.3 * (t - 660) / 180 : t < 1020 ? 0.85 + 0.1 * (t - 840) / 180 : 0.95;
  const mudMove = t => !wet ? 1 : t < 720 ? 0.75 : t < 960 ? 0.75 + 0.2 * (t - 720) / 240 : 0.95;
  const staffB = p.staff === 'berthier';
  const log = [];
  const L = (t, k, x) => { if (rec) log.push({ t, k, x }); };

  // ----- units
  const U = [], by = {};
  let order = 0;
  for (const r of OOB) {
    const [id, n, s, nat, ty, m, q, coh, home, init] = r;
    if (init === 'hal' && p.hal === 'hal') continue;
    const u = { id, n, s, nat, kd: ty, m, m0: m, q, coh, cap: 1, x: 0, y: 0, hx: home ? home[0] : 0, hy: home ? home[1] : 0,
      sec: null, role: 'res', tx: 0, ty: 0, ord: 0, path: null, arr: 0, ready: 1e9, cool: 0, spent: 0, eng: false, tag: '', jx: 0, jy: 0, pi: 0, dest: null, _c: 0, mv: 0, lhsMv: 0, pen: 0, ft: 0 };
    let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; u.jx = (h % 7 - 3) * 0.012; u.jy = (h % 5 - 2) * 0.01;
    if (home) { u.x = u.tx = home[0]; u.y = u.ty = home[1]; }
    if (init === 'off') { u.role = 'off'; u.x = u.tx = 9; u.y = u.ty = 9; }
    else if (init === 'hal') {
      if (p.hal === 'recall') { u.role = 'off'; u.path = ROUTE.hal.map(a => a.slice()); u.arr = 870 + jit(20) + (id === 'hal2' ? 20 : 0); u.x = u.tx = 9; u.y = u.ty = 9; u.dest = home; }
    } else if (init) { u.sec = init; u.role = 'def'; u.ord = order++; }
    if (s === 'F' && d === 0 && home) { u.x = home[0] + u.jx * 3; u.y = home[1] - 1.1 - Math.abs(home[0]) * 0.25; } // French march into position 9:00-10:30
    U.push(u); by[id] = u;
  }
  if (p.lhsprep === 'fort') { by.bar.m = by.bar.m0 = 1000; by.kru.m -= 300; by.kru.m0 -= 300; by.omp.m -= 300; by.omp.m0 -= 300; }
  
  // ----- Prussian timetable
  const fire = p.wavrefire === 'yes' ? true : p.wavrefire === 'no' ? false : chance(0.5);
  const fd = fire ? 0 : 90;
  let zMode = p.zieten;
  if (zMode === 'rnd') { const r = rnd(); zMode = r < 0.6 ? 'hist' : r < 0.85 ? 'away' : 'early'; }
  const setOff = (id, route, arr, ready) => { const u = by[id]; u.path = route.map(a => a.slice()); u.arr = arr; u.ready = ready; };
  setOff('b15', ROUTE.bulow, 750 - fd + jit(15), 990 - fd + jit(15));
  setOff('b13', ROUTE.bulow, 945 - fd + jit(20), 0);
  setOff('pi2', ROUTE.pirch, 1050 - fd * 0.7 + jit(20), 0);
  const zArr = 1065 - (zMode === 'early' ? 45 : 0) + jit(20);
  setOff('z1', zMode === 'away' ? ROUTE.zaway : ROUTE.zieten, zArr, 0);
  setOff('z2', zMode === 'away' ? ROUTE.zaway : ROUTE.zieten, 1170 + jit(20), 0);
  const sight = by.b15.arr + 30; // Napoleon sees the Prussians

  // ----- Grouchy
  let gMarch = null, gNote = '';
  if (p.orders === 'recall') { gMarch = { dep: 450, D: 25 - wing.off }; gNote = 'recalled at dawn'; }
  else if (p.orders === 'guns') { gMarch = { dep: 705, D: 21 - wing.off }; gNote = 'marches to the sound of the guns'; }
  else {
    const ini = Math.min(0.97, wing.ini + (staffB ? 0.15 : 0));
    if (chance(ini)) { gMarch = { dep: 705, D: 21 - wing.off }; gNote = 'marches to the sound of the guns'; }
    else {
      const t2 = staffB ? 930 : 1020;
      if (chance(staffB ? 0.6 : 0.3)) { gMarch = { dep: t2 + 30, D: 15, late: 1 }; gNote = 'turns west on receiving the 13:00 dispatch'; }
    }
  }
  let gInfEta = null, gCavEta = null;
  if (gMarch) {
    gCavEta = gMarch.dep + 60 * gMarch.D / (4.5 * wing.spd) + jit(20);
    gInfEta = gMarch.dep + 60 * gMarch.D / (3.0 * wing.spd) + jit(30);
    if (gCavEta < T1 + 60) setOff('gcv', ROUTE.grouchy, gCavEta - 60, 0);
    if (gInfEta < T1 + 60) setOff('gge', ROUTE.grouchy, gInfEta - 65, 0);
    by.gcv.tag = by.gge.tag = 'g';
  }

  // ----- state
  const st = { hold: { HOU: 'A', LHS: 'A', LEFT: 'A', PLA: 'F' }, crisis: { CR: 0, CL: 0 }, mF: 0.95, mA: 0.82, mP: 0.9,
    gbOn: false, gbSil: 0, houBurn: 0, lhsEng: 0, ammo: p.lhsprep === 'fort' ? 1.6 : 1, out: null, tOut: 0, rout: 0, collapse: 0, wdA: 0, wdP: 0,
    tHou: 0, gStage: 0, b15m: 0, gateDone: 0, plugRes: '', gBrk: 0, mBrk: 0, lhsF: 0, lhsRes: '', lhsOdds: null, neyW: 0, mRes: 0, mOdds: null, plug: null, gEng: 0, gOdds: null, gUnit: 'mg', guard2T: 0, gRep1: 0, minA: 1, tMinA: 0, tLhs: 0, tPla: 0, tGuard: 0, guardRes: '', advance: 0, plaP: 0, link: 0, dukeHit: 0, unionDone: 0, prussSeen: 0, gArr: 0,
    casF: 0, casA: 0, casP: 0, F0: 0, A0: 0, waves: [], neyMode: '', guardT: 0, int: {}, lobauEast: 0, zShift: 0, repF: 0 };
  U.forEach(u => { if (u.s === 'F' && u.role !== 'off' && u.kd !== 'a') st.F0 += u.m; if (u.s === 'A') st.A0 += u.m; });
  st.A0 += p.hal === 'recall' ? 0 : 0;

  let ammoIn = p.ammo === 'in' ? true : p.ammo === 'out' ? false : chance(0.5);
  const gateOpen = p.gate === 'open' ? true : p.gate === 'shut' ? false : chance(0.2);
  const unionRally = p.union === 'rally' ? true : p.union === 'over' ? false : chance(0.35);
  let neyMode = p.ney;
  if (neyMode === 'char') neyMode = chance(cmd.cav) ? 'cav' : 'comb';
  st.neyMode = neyMode;
  const colF = p.erlon === 'col';

  // ----- helpers
  const grp = u => u.s === 'F' ? 'F' : 'X';
  const holdG = sec => SECT[sec].ridge ? 'X' : (st.hold[sec] === 'F' ? 'F' : 'X');
  const avail = (u, mc) => u && (u.role === 'res') && u.coh >= (mc || 0.55) && u.m > 0.25 * u.m0;
  function reslot(sec) {
    const S = SECT[sec], hg = holdG(sec), D = [], A = [], Gs = [];
    for (const u of U) if (u.sec === sec && (u.role === 'atk' || u.role === 'def')) {
      if (u.tag === 'g' && sec === 'PLA' && hg === 'F') Gs.push(u); else if (grp(u) === hg) D.push(u); else A.push(u);
    }
    const put = (arr, list) => { arr.sort((a, b) => a.ord - b.ord); arr.forEach((u, i) => { const b = list[i % list.length], k = Math.floor(i / list.length); u.tx = b[0] + u.jx + k * 0.07; u.ty = b[1] + u.jy - k * 0.07 * Math.sign(b[1] + 0.001); }); };
    if (sec === 'PLA') { put(D, hg === 'F' ? S.Fd : S.Pd); put(A, hg === 'F' ? S.Pa : S.Fa); put(Gs, S.g); }
    else { put(D, S.d); put(A, S.a); }
  }
  function assign(u, sec, why) {
    if (!u || u.role === 'gone' || u.role === 'off') return false;
    const old = u.sec; u.sec = sec; u.ord = order++;
    u.role = grp(u) === holdG(sec) ? 'def' : 'atk';
    if (sec === 'PLA' && u.tag === 'g') u.role = 'atk';
    reslot(sec); if (old && old !== sec) reslot(old);
    return true;
  }
  function toRally(u, pt) {
    const old = u.sec; u.sec = null; u.role = 'ral'; u.tx = pt[0] + u.jx * 2; u.ty = pt[1] + u.jy * 2; if (old) reslot(old);
  }
  function guardOutcome(t, r) {
    const mg = by[st.gUnit]; st.guardRes = r; const second = st.gUnit === 'og';
    const pEng = U.some(u => u.s === 'P' && u.eng);
    if (r === 'rep') {
      for (const u of U) if (u.nat === 'gd' && u.kd === 'i' && u.sec === 'CR') { hurt(u, u.m * 0.2); u.coh = 0.2; toRally(u, SECT.CR.rally); }
      for (const u of U) if (u.s === 'F' && u.sec === 'CR' && u.eng) { u.coh -= 0.15; }
      st.mF -= (second ? 0.24 : 0.14) + (pEng ? 0.05 : 0) + (st.hold.PLA === 'P' || st.link ? 0.1 : 0); st.mA += 0.1;
      if (second) L(t, 'A', 'The Old Guard’s last assault is shot to pieces on the crest. Napoleon has nothing left to throw in.');
      else L(t, 'A', '"La Garde recule!" Close-range volleys from Maitland’s Guards and Halkett’s brigade, and Colborne’s 52nd wheeling onto their flank, break the Middle Guard. The cry runs through the French army.');
      if (!second && st.hold.PLA === 'F' && !st.link && t < 1185 && by.og.role === 'res') { st.guard2T = t + 60; st.guardRes = ''; st.gRep1 = t; }
    } else {
      st.gBrk = 1;
      for (const u of U) if (u.s === 'A' && u.sec === 'CR' && u.eng) { u.coh -= 0.25; if (u.coh < 0.3) toRally(u, [u.x, 0.85]); }
      st.crisis.CR = t; st.mA -= 0.2; st.mF += 0.08;
      L(t, 'F', (second ? 'The Old Guard' : 'The Middle Guard') + ' breaks through the Allied right-centre. Halkett’s and Maitland’s battalions are swept back; Wellington’s line is split.');
    }
  }
  function guardOdds() {
    let sup = 0, A = 0, G0 = 0;
    for (const u of U) if (u.sec === 'CR' && u.eng) { if (u.s === 'F' && u.nat === 'gd' && u.kd === 'i') G0 += u.m * u.q * u.coh; else if (u.s === 'F') sup += u.m * u.q * Math.max(0, u.coh - 0.3); else if (u.s === 'A') A += u.m * u.q * u.coh; }
    for (const u of U) if (u.sec === 'LHS' && u.s === 'F' && u.eng) sup += u.m * u.q * Math.max(0, u.coh - 0.3);
    for (const u of U) if (u.s === 'A' && u.role === 'res' && u.coh > 0.5 && hyp(u.x + 0.5, u.y - 0.25) < 0.95) A += (u.kd === 'c' ? 0.2 : 0.5) * u.m * u.q * u.coh;
    const G = G0 * (1 + 0.6 * Math.min(1, sup / G0)) * (cmd.coord || 1) * (staffB ? 1.04 : 1) * (st.hold.LHS === 'A' ? 0.85 : 1);
    const r = G / Math.max(1, A);
    return { r, p: 1 / (1 + Math.exp(-(r - GTH) / 0.15)) };
  }
  function toRes(u, pt) { const old = u.sec; u.sec = null; u.role = 'res'; u.tx = pt[0]; u.ty = pt[1]; if (old) reslot(old); }
  const engaged = u => u.eng && (u.role === 'atk' || u.role === 'def');
  const setEng = () => { for (const u of U) u.eng = (u.role === 'atk' || u.role === 'def') && hyp(u.x - u.tx, u.y - u.ty) < 0.16; };

  // ----- French waves
  const W = st.waves;
  const wave = (t, sec, ids, x) => W.push(Object.assign({ t, sec, ids, done: 0, cont: 0, end: 1e9, mc: 0.55 }, x || {}));
  wave(690 + d, 'HOU', ['jer'], { cont: 1, end: 1200 + d, msg: 'Reille opens the battle: Jérôme’s division attacks the wood and orchard of Hougoumont.' });
  if (p.hou !== 'mask') {
    wave(720 + d, 'HOU', ['jer2'], { cont: 1, end: 1200 + d, msg: 'Jérôme feeds in Soye’s brigade; the château becomes a battle of its own.' });
    wave(765 + d, 'HOU', ['foy1'], { cont: 1, end: 1200 + d, msg: 'Foy’s division is drawn into Hougoumont.' });
  }
  if (p.hou === 'storm') wave(780 + d, 'HOU', ['foy2', 'bac'], { cont: 1, end: 1200 + d, msg: 'Howitzers and sappers: Reille commits his whole corps to storm the château.' });
  const erlonT = 810 + d;
  wave(erlonT, 'CL', ['qui1', 'don', 'mar'], { major: 1, msg: colF ? 'd’Erlon’s I Corps, 16,000 men in massed divisional columns, advances on the Allied left-centre.' : 'd’Erlon’s I Corps advances in battalion columns, ready to deploy or form square.' });
  wave(erlonT, 'LHS', ['qui2'], { msg: 'Charlet’s brigade assaults La Haye Sainte.' });
  wave(erlonT, 'LEFT', ['dur'], { cont: 1, end: 1230, msg: 'Durutte’s division engages Saxe-Weimar’s Nassauers at Papelotte and La Haie.' });
  if (p.hou === 'mask') wave(erlonT, 'CR', ['jer2', 'foy1', 'foy2', 'bac'], { major: 1, msg: 'With Hougoumont only masked, Reille’s divisions attack the right-centre alongside d’Erlon.' });
  if (p.lobau === 'main') wave(erlonT + 40, 'CL', ['sim', 'jea'], { major: 1, needEng: 1, msg: 'Lobau’s VI Corps follows d’Erlon as a second wave.' });
  wave(930 + d, 'LHS', ['qui2', 'qui1', 'don'], { max: 2, mc: 0.6, msg: 'A second assault on La Haye Sainte.' });
  const neyT = 960 + d;
  if (neyMode !== 'hold') {
    const comb = neyMode === 'comb';
    wave(neyT, 'CR', ['mil', 'lef'], { cont: 1, end: 1080 + d, mc: 0.6, cav: 1, major: 1, msg: comb ? cmd.n + ' launches a combined assault on the right-centre: cuirassiers, infantry and horse batteries together.' : cmd.n + ' launches Milhaud’s cuirassiers and the Guard light cavalry against the right-centre, without infantry support.' });
    wave(neyT + 60, 'CR', ['kel', 'guy'], { cont: 1, end: 1080 + d, mc: 0.6, cav: 1, msg: 'Kellermann’s corps and Guyot’s Guard heavy cavalry join the charges, 9,000 horsemen in all.' });
    if (comb) wave(neyT, 'CR', ['bac', 'foy2', 'jer2', 'foy1', 'mar'], { cont: 1, end: 1080 + d, mc: 0.55, inf: 1, max: 3, msg: '' });
  }
  wave(1080 + d, 'LHS', ['don', 'qui2', 'qui1', 'mar', 'bac'], { cont: 1, end: 1230, mc: 0.5, max: 2, eng: 1, msg: 'Ney throws everything at La Haye Sainte; sappers break into the barn.' });
  wave(1110 + d, 'CR', ['bac', 'foy2'], { major: 1, mc: 0.5, msg: 'Bachelu and Jamin’s brigade attack between Hougoumont and the main road.' });

  // ----- simulation loop
  const frames = rec ? [] : null;
  const curve = []; // mF, mA every 15 min
  let casStepF = 0, casStepA = 0, casStepP = 0;
  const hurt = (u, c) => { c = Math.min(c, u.m - 1); if (c <= 0) return 0; u.m -= c; if (u.s === 'F') casStepF += c; else if (u.s === 'A') casStepA += c; else casStepP += c; return c; };

  function phEvents(t, k, done) {
    // --- arrivals
    for (const u of U) if (u.role === 'off' && u.path && t >= u.arr) {
      u.role = 'mar'; u.x = u.path[0][0]; u.y = u.path[0][1]; u.pi = 1; u.tx = u.path[1][0]; u.ty = u.path[1][1];
      if (u.id === 'b15') L(t, 'P', 'Bülow’s IV Corps reaches Chapelle-Saint-Lambert. Napoleon sees "a dark cloud" on the heights to the east.');
      if (u.id === 'z1') L(t, 'P', zMode === 'away' ? 'Zieten, told that Wellington is retreating, turns his I Corps south towards Plancenoit.' : 'Zieten’s I Corps nears Ohain on the road from Wavre.');
      if (u.id === 'gcv') L(t, 'F', 'Exelmans’ dragoons, the vanguard of the right wing, appear at Maransart.');
      if (u.id === 'gge') L(t, 'F', 'Gérard’s IV Corps comes up through Maransart: ' + wing.n + ' has arrived.');
      if (u.id === 'hal1') L(t, 'A', 'Colville’s brigades from Hal reach Braine-l’Alleud.');
    }
    // --- scripted / fortune events
    if (!st.gateDone && t >= 750 + d && st.hold.HOU === 'A' && U.some(u => u.sec === 'HOU' && u.s === 'F' && engaged(u))) {
      st.gateDone = t;
      if (gateOpen) { for (const h of U) if (h.s === 'A' && h.sec === 'HOU') { hurt(h, h.m * 0.2); h.coh = Math.min(h.coh, 0.2); } for (const f of U) if (f.s === 'F' && f.sec === 'HOU' && f.eng) f.coh = Math.min(1, f.coh + 0.2); L(t, 'F', 'Legros’ men axe open the north gate of Hougoumont and pour into the courtyard.'); }
      else L(t, 'A', 'Legros’ men break through the north gate of Hougoumont; Macdonell and a handful of Guardsmen force it shut.');
    }
    const burnT = p.hou === 'storm' ? 795 + d : 900 + d;
    if (t === burnT && st.hold.HOU === 'A') { st.houBurn = 1; hurt(by.hou, by.hou.m * 0.06); by.hou.coh -= 0.1; L(t, 'F', 'Howitzer shells set the château and barns of Hougoumont ablaze; the defenders hold on in the burning buildings.'); }
    if (t === 860 + d && st.hold.LHS === 'A' && by.omp.m > 600) { const x = 250, b = by.bar; by.omp.m -= x; by.omp.m0 -= x; b.coh = (b.coh * b.m + 0.9 * x) / (b.m + x); b.m += x; b.m0 += x; L(t, 'A', 'Two companies of the 1st Light Battalion KGL reinforce Baring in La Haye Sainte.'); }
    if (t === 945 + d && st.hold.LHS === 'A' && by.kru.m > 600) { const x = 200, b = by.bar; by.kru.m -= x; by.kru.m0 -= x; b.coh = (b.coh * b.m + 0.85 * x) / (b.m + x); b.m += x; b.m0 += x; }
    if (t === 990 && ammoIn && st.hold.LHS === 'A') { st.ammo = Math.min(2, st.ammo + 1.3); L(t, 'A', 'A cart of Baker-rifle cartridges reaches Baring at La Haye Sainte.'); }
    if (!st.dukeHit && !done && ((p.duke === 'hit' && t === 1020) || (p.duke === 'rnd' && t >= 840 && t <= 1200 && chance(0.0012)))) {
      st.dukeHit = t; st.mA -= 0.12; L(t, 'A', 'Wellington is struck down. The Prince of Orange, 23, takes command of the line.');
    }
    if (!st.lobauEast && t >= (p.lobau === 'east' ? sight : by.b15.ready - 20)) {
      st.lobauEast = t; ['sim', 'jea', 'dom'].forEach(id => { const u = by[id]; if (u.role !== 'gone') assign(u, 'PLA'); });
      L(t, 'F', p.lobau === 'east' ? 'Napoleon turns Lobau’s VI Corps and Domon’s cavalry to face east, towards the Bois de Paris.' : 'With Bülow attacking, Lobau has to be pulled out of the main assault and sent to Plancenoit.');
    }
    if (p.lobau === 'main' && t === sight) { assign(by.dom, 'PLA'); }
    if (!st.zShift && zMode !== 'away' && t >= zArr + 25) {
      st.zShift = t; by.viv.tx = -0.38; by.viv.ty = 0.42; by.van.tx = -0.62; by.van.ty = 0.46; by.viv.hx = -0.38; by.viv.hy = 0.42; by.van.hx = -0.62; by.van.hy = 0.46;
      L(t, 'A', 'With Prussians in sight at Ohain, Vivian and Vandeleur bring their hussars and light dragoons to the centre.');
    }
    // Wellington shifts his reserves towards the threatened right-centre
    if (t === 930 + d) {
      const mvR = (id, x, y) => { const u = by[id]; if (u && u.role === 'res') { u.tx = u.hx = x; u.ty = u.hy = y; } };
      mvR('ada', -0.95, 0.3); mvR('dup', -1.12, 0.42); mvR('hha', -1.32, 0.46); mvR('cha', -0.62, 0.78);
      if (p.hal !== 'hal') { mvR('hal1', -0.75, 0.62); mvR('hal2', -0.2, 0.7); }
      L(t, 'A', 'Wellington draws Adam’s and Du Plat’s brigades in behind Hougoumont and calls Chassé’s division in from Braine-l’Alleud.');
    }
    if ((st.tLhs && t === st.tLhs + 10) || t === 1110 + d) {
      const mvR = (id, x, y) => { const u = by[id]; if (u && u.role === 'res' && !u.lhsMv) { u.lhsMv = 1; u.tx = u.hx = x; u.ty = u.hy = y; } };
      mvR('lam', 0.06, 0.36); mvR('cha', -0.45, 0.5); mvR('ada', -0.85, 0.25);
    }
    if (!st.gStage && p.guard !== 'hold' && (t === 1120 + d || (p.guard === 'early' && st.tLhs && t >= st.tLhs))) {
      st.gStage = t; by.mg.tx = -0.12; by.mg.ty = -1.3; by.og.tx = 0.05; by.og.ty = -1.62;
      L(t, 'F', 'Napoleon brings the Guard forward to La Belle Alliance.');
    }
    // Grand battery
    if (t === 720 + d) { by.gb.tx = PL.gb[0]; by.gb.ty = PL.gb[1]; }
    if (t === 780 + d) { st.gbOn = true; L(t, 'F', 'The Grand Battery, some 80 guns, opens fire on the Allied centre.'); }

  }
  function phFrench(t, k, done) {
    // --- French AI
    if (!done) {
      for (const w of W) {
        if (t < w.t || t > w.end) continue;
        if (w.done && !w.cont) continue;
        if (SECT[w.sec].strong && st.hold[w.sec] === 'F' && w.sec !== 'PLA') continue;
        if (w.needEng && !w.done && !U.some(u => u.s === 'F' && u.sec === w.sec && u.eng && u.kd === 'i')) { w.done = 1; continue; }
        let n = 0;
        if (w.max) { for (const u of U) if (u.s === 'F' && u.sec === w.sec && u.role === 'atk') n++; if (n >= w.max) continue; }
        const n0 = n;
        for (const id of w.ids) {
          const u = by[id]; if (!u) continue;
          if (w.cav && u.kd !== 'c') continue;
          if (avail(u, w.done ? Math.max(w.mc, 0.62) : w.mc)) { if (w.max && n >= w.max) break; assign(u, w.sec); n++; }
        }
        if (!w.done && w.msg && n > n0) L(t, 'F', w.msg);
        if (!w.done && n > n0 && w.eng) st.eng = 1;
        if (n > n0) w.done = 1;
      }
      // Imperial Guard
      if (!st.guardT && p.guard !== 'hold') {
        if (p.guard === 'hist' && t === 1170 + d) st.guardT = t;
        if (p.guard === 'early' && ((st.tLhs && t >= st.tLhs + 25) || t === 1140 + d)) st.guardT = t;
        if (st.guardT) {
          if (st.hold.PLA === 'P' && by.mg.m > 2500) { const x = 1400; by.mg.m -= x; by.mg.m0 -= x; by.yg.m += x; by.yg.m0 += x; by.yg.coh = Math.max(by.yg.coh, 0.75); if (by.yg.role === 'res' || by.yg.role === 'ral') { by.yg.role = 'res'; assign(by.yg, 'PLA'); } L(t, 'F', 'With Plancenoit in Prussian hands, three battalions of the Middle Guard have to be sent to the right.'); }
          assign(by.mg, 'CR');
          if (by.og.role === 'res' && st.hold.PLA === 'F') { /* og stays as last reserve */ }
          let sup = 0;
          for (const u of U) if (u.s === 'F' && u.tag !== 'g' && u.id !== 'og' && u.id !== 'og1' && u.id !== 'yg' && u.id !== 'gb' && u.role === 'res' && u.m > 0.3 * u.m0) {
            if (u.kd === 'i' && u.coh >= 0.5) { assign(u, u.hx > 0.15 ? 'CL' : 'CR'); sup += u.m; }
            else if (u.kd === 'c' && u.coh >= 0.65 && u.m > 0.5 * u.m0 && u.id !== 'dom' && u.id !== 'pir' && u.id !== 'jac') { assign(u, 'CR'); sup += u.m; }
          }
          L(t, 'F', 'The Imperial Guard advances: battalions of the Middle Guard climb towards the Allied right-centre' + (sup > 3000 ? ', the rest of the army moving up in support.' : '.'));
        }
      }
      // Plancenoit
      if (st.hold.PLA === 'P') {
        const yg = by.yg, og1 = by.og1;
        if (yg.role === 'res' && yg.coh > 0.5) { assign(yg, 'PLA'); L(t, 'F', 'Plancenoit lost: Napoleon sends Duhesme’s Young Guard to retake it.'); }
        else if (yg.role !== 'atk' && og1.role === 'res' && og1.coh > 0.5) { assign(og1, 'PLA'); L(t, 'F', 'Two battalions of the Old Guard go in at Plancenoit with the bayonet, drums beating.'); }
        for (const id of ['sim', 'jea']) { const u = by[id]; if (avail(u, 0.6)) assign(u, 'PLA'); }
      } else if (st.hold.PLA === 'F') {
        for (const id of ['sim', 'jea', 'dom', 'yg', 'og1']) { const u = by[id]; if (u.role === 'res' && st.lobauEast && (id === 'sim' || id === 'jea' || id === 'dom') && u.coh > 0.5) assign(u, 'PLA'); }
      }
    }
  }
  function phAllied(t, k, done) {
    // --- Allied & Prussian AI
    if (!done) {
      // reserves
      const feedEvery = st.dukeHit ? 4 : 1, thr = st.dukeHit ? 0.45 : 0.56;
      if (k % feedEvery === 0) for (const sec of ['HOU', 'CR', 'CL', 'LEFT']) {
        if (SECT[sec].strong && st.hold[sec] !== 'A') continue;
        let mX = 0, cX = 0, mFe = 0, coming = 0;
        for (const u of U) {
          if (u.sec !== sec || u.role === 'off') continue;
          if (u.s === 'F' && (u.role === 'atk' || u.role === 'def') && engaged(u)) mFe += u.m * u.q;
          if (u.s !== 'F' && (u.role === 'def' || u.role === 'atk')) { if (engaged(u)) { mX += u.m * u.q; cX += u.m * u.q * u.coh; } else coming++; }
        }
        const ac = mX ? cX / mX : 0;
        const need = (mFe > 0 && (ac < thr || mFe > 1.35 * mX)) || (mX < (sec === 'HOU' ? 900 : sec === 'LEFT' ? 1500 : 3500) && mFe > 0) || (RIDGE.includes(sec) && mX < 2500);
        const cri = RIDGE.includes(sec) && st.crisis[sec];
        if ((need && coming === 0) || (cri && coming < 3)) {
          const pref = sec === 'HOU' ? ['byn', 'dup', 'hha'] : sec === 'LEFT' ? ['vin'] : [];
          let best = null, bd = 1e9;
          for (const id of pref) { const u = by[id]; if (avail(u, 0.5)) { best = u; break; } }
          if (!best && sec !== 'HOU') for (const u of U) if (u.s === 'A' && u.kd === 'i' && avail(u, 0.5) && u.id !== 'byn') {
            const S = SECT[sec].d[0], dd = hyp(u.x - S[0], u.y - S[1]); if (dd < bd) { bd = dd; best = u; }
          }
          if (best) assign(best, sec);
        }
      }
      // heavy cavalry counter-charge against infantry on the ridge
      for (const sec of ['CL', 'CR']) {
        let infF = [], mI = 0, cavF = 0, mX = 0, cX = 0;
        for (const u of U) if (u.sec === sec && engaged(u)) {
          if (u.s === 'F') { if (u.kd === 'i' && u.nat !== 'gd') { infF.push(u); mI += u.m; } else if (u.kd === 'c') cavF += u.m; }
          else { mX += u.m * u.q; cX += u.m * u.q * u.coh; }
        }
        if (mI < 1500) continue;
        const ac = mX ? cX / mX : 0;
        if (!(ac < 0.62 || mI * 1.0 > mX * 1.1)) continue;
        if (!infF.some(u => u.coh < 0.9)) continue;
        const cands = [];
        for (const u of U) if (u.s === 'A' && u.kd === 'c' && u.role === 'res' && !u.spent && t >= u.cool && u.coh > 0.6 && u.m > 0.4 * u.m0) {
          const S = SECT[sec].d[1]; if (hyp(u.x - S[0], u.y - S[1]) < 1.3) cands.push(u);
        }
        if (!cands.length) continue;
        let C = 0; cands.forEach(c => C += c.m * c.q * c.coh);
        const ff = (colF && ['qui1', 'don', 'mar', 'qui2'].some(id => infF.includes(by[id]))) ? 1 : colF ? 0.8 : 0.55;
        const cavCover = cavF > 1200 ? 0.3 : cavF > 600 ? 0.6 : 1;
        let taken = 0;
        for (const u of infF) { const share = u.m / mI; const loss = Math.min(0.42 * u.m, C * 1.05 * share * (1.3 - u.coh) * ff * cavCover * noise(0.15) * (1 - Math.min(0.5, u.pen))); taken += hurt(u, loss); u.coh -= 0.55 * ff * cavCover; if (cavCover > 0.5 || u.coh < 0.4) toRally(u, SECT[sec].rally); }
        const first = !st.unionDone && cands.some(c => c.id === 'ucb' || c.id === 'hcb');
        for (const c of cands) { hurt(c, c.m * (cavCover < 1 ? 0.16 : 0.07)); c.coh -= cavCover < 1 ? 0.4 : 0.3; c.pen += 0.08; c.cool = t + 40; c.x = (c.x + SECT[sec].a[0][0]) / 2; c.y = (c.y + SECT[sec].a[0][1]) / 2; }
        st.mF -= 0.03; st.mA += 0.03; st.int[sec] += taken;
        L(t, 'A', (first ? 'Uxbridge launches the Household and Union Brigades. ' : 'Allied cavalry charges the attacking infantry. ') + 'The French columns are ridden down: ' + Math.round(taken / 100) * 100 + ' men lost' + (first && colF ? ', two eagles taken.' : '.'));
        if (first) {
          st.unionDone = t;
          const ucb = by.ucb, hcb = by.hcb;
          if (!unionRally) {
            st.gbSil = t + 35; by.gb.m = Math.max(40, by.gb.m - 6);
            if (cands.includes(ucb)) { hurt(ucb, ucb.m * 0.55); ucb.coh = 0.15; ucb.spent = 1; ucb.x = PL.gb[0]; ucb.y = PL.gb[1] - 0.1; }
            if (cands.includes(hcb)) { hurt(hcb, hcb.m * 0.35); hcb.coh = 0.3; hcb.cool = t + 200; }
            st.mA -= 0.02;
            L(t + 10, 'F', 'The Union Brigade gallops on into the Grand Battery and is cut to pieces by Jacquinot’s lancers and Travers’ cuirassiers. Ponsonby is killed.');
          } else L(t + 10, 'A', 'The trumpets sound the rally: the Union Brigade re-forms behind the ridge, blown but intact.');
        }
      }
      // light cavalry counter-charges against French cavalry
      if (st.int) for (const sec of ['CR']) {
        let cavF = [], mc = 0, cc = 0;
        for (const u of U) if (u.sec === sec && engaged(u) && u.s === 'F' && u.kd === 'c') { cavF.push(u); mc += u.m; cc += u.m * u.coh; }
        if (mc < 800 || cc / mc > 0.6) continue;
        const cands = U.filter(u => u.s === 'A' && u.kd === 'c' && u.role === 'res' && !u.spent && t >= u.cool && u.coh > 0.55 && u.m > 0.35 * u.m0 && hyp(u.x + 0.45, u.y - 0.3) < 1.3).slice(0, 2);
        if (!cands.length) continue;
        let C = 0; cands.forEach(c => C += c.m * c.q * c.coh);
        const r = Math.min(1.5, C / mc);
        for (const u of cavF) { hurt(u, C * 0.1 * u.m / mc); u.coh -= 0.18 * r; }
        for (const c of cands) { hurt(c, c.m * 0.07); c.coh -= 0.22; c.cool = t + 30; }
      }
      // Prussians
      for (const u of U) {
        if (u.s !== 'P' || u.role !== 'res') continue;
        if (st.wdP) continue;
        const z = u.id === 'z1' || u.id === 'z2';
        if (u.id === 'b15' && t < u.ready) continue;
        if (z && zMode !== 'away') assign(u, 'LEFT'); else assign(u, 'PLA');
        if (u.id === 'b15' && !st.b15m) { st.b15m = 1; L(t, 'P', 'Blücher will wait no longer: Bülow’s leading brigades storm out of the Bois de Paris against Lobau.'); }
      }
      // Grouchy's men
      for (const u of U) if (u.tag === 'g' && u.role === 'res') {
        assign(u, 'PLA');
        if (!st.gArr) { st.gArr = t; const pe = U.some(v => v.s === 'P' && v.sec === 'PLA'); if (pe) { st.mP -= 0.12; st.mF += 0.05; L(t, 'F', wing.n + '’s columns fall on the Prussian flank and rear between Maransart and Lasne.'); } }
      }
      // Hal troops
      for (const u of U) if ((u.id === 'hal1' || u.id === 'hal2') && u.role === 'res' && u.dest && !u.mv) { u.mv = 1; u.tx = u.dest[0]; u.ty = u.dest[1]; }
    }
  }
  function phMove(t, k) {
    // --- movement
    const mm = mudMove(t);
    for (const u of U) {
      if (u.role === 'off' || u.role === 'gone') continue;
      if (u.role === 'mar') {
        const sp = 0.3;
        const dx = u.tx - u.x, dy = u.ty - u.y, dd = hyp(dx, dy);
        if (dd <= sp) { u.x = u.tx; u.y = u.ty; u.pi++; if (u.pi < u.path.length) { u.tx = u.path[u.pi][0]; u.ty = u.path[u.pi][1]; } else { u.role = 'res'; u.hx = u.x; u.hy = u.y; if (u.dest) { u.tx = u.dest[0]; u.ty = u.dest[1]; u.hx = u.tx; u.hy = u.ty; } } }
        else { u.x += dx / dd * sp; u.y += dy / dd * sp; }
        continue;
      }
      const sp = (u.kd === 'c' ? 0.48 : u.kd === 'a' ? 0.14 : u.kd === 'g' ? 0 : u.role === 'rout' ? 0.32 : 0.22) * (u.role === 'rout' || u.role === 'wd' ? 1 : mm);
      const dx = u.tx - u.x, dy = u.ty - u.y, dd = hyp(dx, dy);
      if (dd < 1e-6 || sp === 0) continue;
      if (dd <= sp) { u.x = u.tx; u.y = u.ty; } else { u.x += dx / dd * sp; u.y += dy / dd * sp; }
    }
  }
  function phCombat(t, k) {
      // --- bombardment
      if (st.gbOn && t >= st.gbSil) {
        const target = t < neyT ? 'CL' : 'CR';
        const tgt = U.filter(u => u.s === 'A' && u.sec === target && u.role === 'def' && engaged(u));
        let tm = 0; tgt.forEach(u => tm += u.m);
        const square = U.some(u => u.s === 'F' && u.kd === 'c' && u.sec === target && engaged(u)) || (t >= neyT && t < neyT + 150 && neyMode !== 'hold');
        const vul = p.slope === 'rev' ? 0.5 : 0.9;
        const c = 0.7 * (by.gb.m + 30) * mudArt(t) * vul * (square ? 1.8 : 1) * noise(0.2);
        if (tm) for (const u of tgt) { const cu = c * u.m / tm * (u.id === 'byl' ? 1.8 : 1); hurt(u, cu); u.coh -= cu / u.m * (u.q < 0.9 ? 1.7 : 1.2); }
        st.int[target] += c * 0.3;
      }
      if (st.tLhs) { // French guns and skirmishers at the farm, 300 m from the crest
        const tgt = U.filter(u => u.s === 'A' && (u.sec === 'CR' || u.sec === 'CL') && u.role === 'def' && engaged(u) && Math.abs(u.x) < 0.5);
        let tm = 0; tgt.forEach(u => tm += u.m);
        const c = 40 * mudArt(t) * noise(0.2);
        if (tm) for (const u of tgt) { const cu = c * u.m / tm; hurt(u, cu); u.coh -= cu / u.m * 2 + 0.009; }
      }

      if (!st.neyW && t >= neyT && neyMode !== 'hold' && (by.mil.sec === 'CR' && by.mil.eng || by.lef.sec === 'CR' && by.lef.eng)) st.neyW = t;
      // --- the Guard's assault is decided after a quarter of an hour at close range
      if (st.guard2T && t === st.guard2T && !st.out) {
        st.gUnit = 'og'; st.gEng = 0; assign(by.og, 'CR'); if (by.mg.role === 'res' && by.mg.coh > 0.45) assign(by.mg, 'CR');
        for (const u of U) if (u.s === 'F' && u.tag !== 'g' && u.role === 'res' && u.coh >= 0.55 && u.m > 0.3 * u.m0 && (u.kd === 'i' || u.kd === 'c') && !['og1', 'yg', 'dom', 'pir', 'jac', 'sim', 'jea'].includes(u.id)) assign(u, 'CR');
        L(t, 'F', 'With his right still holding, Napoleon gathers the Old Guard and every rallied battalion for a second assault.');
      }
      if (st.neyW && !st.mRes && t >= st.neyW + 30) {
        st.mRes = t;
        let F = 0, A = 0;
        const comb = neyMode === 'comb';
        for (const u of U) if (u.sec === 'CR' && u.eng) { if (u.s === 'F') F += u.m * u.q * u.coh * (u.kd === 'c' ? (comb ? 0.8 : 0.3) : 1); else A += u.m * u.q * u.coh; }
        for (const u of U) if (u.s === 'A' && u.role === 'res' && u.coh > 0.5 && hyp(u.x + 0.5, u.y - 0.25) < 0.95) A += (u.kd === 'c' ? 0.2 : 0.5) * u.m * u.q * u.coh;
        F *= (comb ? 1.5 * (cmd.coord || 1) : 1) * (staffB ? 1.04 : 1) * (st.hold.LHS === 'A' ? 0.9 : 1);
        const r = F / Math.max(1, A), pr = 1 / (1 + Math.exp(-(r - MTH) / 0.1)); st.mOdds = { r, p: pr };
        if (chance(pr)) {
          st.mBrk = 1;
          for (const u of U) if (u.s === 'A' && u.sec === 'CR' && u.eng) { u.coh -= 0.25; if (u.coh < 0.3) toRally(u, [u.x, 0.85]); }
          st.crisis.CR = t; st.mA -= 0.18; st.mF += 0.06;
          L(t, 'F', comb ? 'Squares forced to stand against infantry volleys and canister at close range give way: the right-centre breaks.' : 'A square is ridden down and the cuirassiers pour through the gap on the right-centre.');
        }
      }
      const gu = by[st.gUnit];
      if (gu.sec === 'CR' && gu.eng && !st.guardRes) {
        if (!st.gEng) st.gEng = t;
        else if (t >= st.gEng + 15) { const g = guardOdds(); st.gOdds = g; guardOutcome(t, chance(g.p) ? 'brk' : 'rep'); }
      }
      // --- combat
      for (const sec in SECT) {
        const S = SECT[sec];
        const F = [], X = [];
        for (const u of U) if (u.sec === sec && engaged(u) && u.kd !== 'a') (u.s === 'F' ? F : X).push(u);
        if (!F.length || !X.length) continue;
        const hg = holdG(sec), holderF = hg === 'F';
        let cover = S.cover;
        if (sec === 'HOU' && st.houBurn) cover *= 0.78;
        if (sec === 'LHS') { if (p.lhsprep === 'fort') cover *= 1.3; if (st.eng) cover *= 0.8; }
        if (S.ridge) { cover = p.slope === 'rev' ? S.cover : 1.1; if (st.hold.HOU === 'F' && sec === 'CR') cover *= 0.85; }
        if (sec === 'PLA') cover = holderF ? S.cover : 1.5;
        const sum = arr => { let m = 0, c = 0, i = 0, cav = 0; for (const u of arr) { m += u.m; c += u.m * u.coh; if (u.kd === 'c') cav += u.m; else i += u.m; } return { m, coh: m ? c / m : 0, cav, inf: i }; };
        const sF = sum(F), sX = sum(X);
        const cavFrac = sF.cav / sF.m;
        const sqr = S.ridge && cavFrac > 0.65 && sX.inf > 0.5 * sX.m;
        const comb = S.ridge && cavFrac > 0.15 && cavFrac <= 0.65 && sF.inf > 1500;
        const ammoF = u => u.id === 'bar' ? 0.3 + 0.7 * Math.min(1, st.ammo) : 1;
        const fireOf = (arr, isF) => { let f = 0; for (const u of arr) { let ft = u.kd === 'c' ? 0.15 : 1; if (!isF && sqr && u.kd !== 'c') ft *= 0.7; f += u.m * u.q * (0.35 + 0.65 * u.coh) * ft * ammoF(u); } return f; };
        let fF = fireOf(F, true), fX = fireOf(X, false);
        if (S.strong) { if (holderF) fF *= cover; else fX *= cover; }
        const ma = 0.6 + 0.4 * mudArt(t);
        let artX = sec === 'PLA' ? U.filter(u => u.s === 'P' && u.sec === 'PLA').length * 22 : S.artA;
        if (p.hal !== 'hal' && (sec === 'CR')) artX += 12;
        let artF = S.artF + (comb && neyMode === 'comb' ? 24 : 0) + (st.tLhs && S.ridge ? 16 : 0);
        fF += artF * 10 * ma * (holderF ? 1 : (S.strong ? 0.5 : 0.8));
        fX += artX * 10 * ma * (holderF ? (S.strong ? 0.5 : 0.8) : 1) * (sqr ? 1.2 : 1);
        // vulnerability
        const vulU = u => {
          let v = grp(u) === hg ? 1 / cover : (S.strong ? 1.3 : 1);
          if (u.s === 'F' && !holderF) { if (colF && ['qui1', 'don', 'mar', 'qui2'].includes(u.id) && sec !== 'LHS') v *= 1.35; if (u.kd === 'c') v *= 1.15; }
          if (u.s !== 'F' && comb && u.kd !== 'c') v *= 1.45;
          if (u.s === 'P' && st.gArr && sec === 'PLA' && F.some(f => f.tag === 'g')) v *= 1.25;
          return v;
        };
        const n = noise(0.22);
        for (const u of F) u.ft = 1; for (const u of X) u.ft = 1;
        const casX = K * fF * n, casF = K * fX / n;
        const dist = (arr, cas) => { let w = 0; for (const u of arr) w += u.m * vulU(u); let tot = 0; for (const u of arr) { const c = cas * u.m * vulU(u) / w * (w / (arr.reduce((a, b) => a + b.m, 0)) ); u._c = hurt(u, c); tot += u._c; } return tot; };
        const cX = dist(X, casX), cF = dist(F, casF);
        st.int[sec] += cX + cF;
        // shock / cohesion
        const shockOf = (arr, isF, isHolder) => { let s = 0; for (const u of arr) { let st_ = (u.kd === 'c' ? (sqr && isF ? 0.22 : 1.1) : 1) * (u.id === 'bar' ? 0.3 + 0.7 * Math.min(1, st.ammo) : 1); s += u.m * u.q * Math.max(0.05, u.coh) * st_; } if (isHolder) s *= S.strong ? Math.pow(cover, 1.5) : Math.sqrt(cover); return s; };
        let shF = shockOf(F, true, holderF) * (isFinite(cmd.coord) ? (S.ridge || sec === 'LHS' ? cmd.coord : 1) : 1) * (comb ? 1.25 * (cmd.coord || 1) : 1) * (staffB ? 1.04 : 1);
        if (sec === 'PLA' && F.some(f => f.tag === 'g')) shF *= 1.25 * wing.skill;
        let shX = shockOf(X, false, !holderF);
        const rF = shF / Math.max(1, shX), rX = 1 / Math.max(0.01, rF);
        const frF = S.strong && !holderF ? 0.03 : 0, frX = S.strong && holderF ? 0.03 : 0;
        const kF = S.strong && holderF ? 1.1 : 1.7, kX = S.strong && !holderF ? 1.1 : 1.7;
        for (const u of F) { u.coh -= kF * (u._c / Math.max(1, u.m)) * (u.q < 0.95 ? 1.15 : 1) + 0.011 * Math.max(0, Math.min(2.5, rX) - 0.85) + 0.003 + frF; }
        if (S.ridge && p.slope === 'fwd') for (const u of X) u.coh -= 0.004;
        for (const u of X) { u.coh -= kX * (u._c / Math.max(1, u.m)) * (u.q < 0.9 ? 1.2 : 1) + 0.011 * Math.max(0, Math.min(2.5, rF) - 0.85) + 0.003 + frX; }
        if (sec === 'LHS') st.ammo = Math.max(0, st.ammo - (p.lhsprep === 'fort' ? 0.03 : 0.04));

        // --- outcomes in sector
        const atk0 = holderF ? X : F;
        for (const u of atk0) if (u.coh < 0.28 && atk0.length > 1 && u.id !== 'mg') {
          u.pen += 0.06; toRally(u, u.s === 'F' ? S.rally : (u.s === 'P' ? (sec === 'PLA' ? [2.9, -1.7] : [2.8, 0.2]) : [u.x, 0.7]));
        }
        const atk = (holderF ? X : F).filter(u => u.sec === sec), hol = holderF ? F : X;
        if (!atk.length) continue;
        const sa = sum(atk), sh = sum(hol);
        if (sa.coh < 0.33) { // attack repulsed
          for (const u of atk) u.pen += 0.06;
          for (const u of atk) toRally(u, holderF ? (u.s === 'P' ? (sec === 'PLA' ? [2.9, -1.7] : [2.8, 0.2]) : [u.x, 0.7]) : S.rally);
          if (!holderF) {
            const big = sa.m > 3500;
            if (big) { st.mF -= st.repF > 2 ? 0.008 : 0.02; st.mA += 0.01; st.repF++; }
            if (atk.includes(by.mg) && !st.guardRes) guardOutcome(t, 'rep');
            else if (sec === 'CR' && atk.some(u => u.kd === 'c') && big && t < 1140) L(t, 'A', 'The French cavalry recoils from the squares and rallies in the valley.');
            else if (sec === 'CL' && atk.some(u => ['qui1', 'don', 'mar'].includes(u.id))) L(t, 'A', 'd’Erlon’s attack on the left-centre is thrown back.');
            else if (sec === 'PLA') L(t, 'P', 'The French counter-attack at Plancenoit fails.');
            else if (sec === 'HOU' && big) L(t, 'A', 'Another assault on Hougoumont breaks against the walls.');
          } else {
            if (sec === 'PLA') L(t, 'F', 'The Prussian assault on Plancenoit is beaten off.');
            if (sec === 'LEFT') L(t, 'F', 'The attack on Papelotte is repulsed.');
          }
        } else if (sec === 'LHS' && st.eng && !st.lhsRes) {
          if (!st.lhsF) st.lhsF = t;
          else if (t >= st.lhsF + 25) {
            const am = Math.min(1, st.ammo);
            const pf = Math.max(0.04, Math.min(0.97, 0.95 - 0.55 * am - (p.lhsprep === 'fort' ? 0.35 : 0) - 0.0004 * Math.max(0, by.bar.m - 400)));
            st.lhsOdds = pf;
            if (chance(pf)) { st.lhsRes = 'fall'; by.bar.coh = 0.05; for (const u of atk) u.coh = Math.max(u.coh, 0.5); }
            else {
              st.lhsRes = 'hold'; for (const u of atk) { u.pen += 0.06; toRally(u, S.rally); }
              for (const w of W) if (w.sec === 'LHS') w.end = t;
              st.mF -= 0.02; st.mA += 0.03;
              L(t, 'A', 'The last assault on La Haye Sainte is beaten off. Baring’s riflemen, firing from loopholes and the burning barn, still hold the farm.');
            }
          }
        } else if (sh.coh < 0.27 && sa.coh > 0.4) {
          if (S.strong) {
            const newH = atk[0].s === 'F' ? 'F' : atk[0].s;
            for (const u of hol) { if (u.kd === 'g') { hurt(u, u.m * 0.6); u.role = 'gone'; u.sec = null; u.tx = u.x; u.ty = u.y + (u.s === 'F' ? -0.4 : 0.5); } else toRally(u, holderF ? (sec === 'PLA' ? S.rally : [u.x, -1.2]) : [u.x, 0.75]); }
            st.hold[sec] = newH;
            for (const u of atk) { u.role = grp(u) === holdG(sec) ? 'def' : 'atk'; }
            reslot(sec);
            if (sec === 'HOU') { st.tHou = t; st.mF += 0.03; st.mA -= 0.07; L(t, 'F', 'Hougoumont falls. The bastion of Wellington’s right is in French hands.'); }
            if (sec === 'LHS') {
              st.tLhs = t; st.mF += 0.03; st.mA -= 0.05;
              L(t, 'F', 'La Haye Sainte falls: Baring’s riflemen, out of ammunition, fight their way out. French guns and skirmishers move up to 300 m from the crest.');
              if (by.omp.sec === 'CR' && chance(0.6)) { hurt(by.omp, by.omp.m * 0.4); by.omp.coh -= 0.3; L(t + 5, 'A', 'Ordered by the Prince of Orange to deploy in line and retake the farm, Ompteda’s 5th Line KGL is cut down by cuirassiers. Ompteda is killed.'); }
            }
            if (sec === 'LEFT') { st.mF += 0.01; st.mA -= 0.02; L(t, 'F', 'Durutte’s men take Papelotte and La Haie.'); }
            if (sec === 'PLA') {
              if (newH === 'P') { st.plaP = t; if (!st.tPla) st.tPla = t; st.mF -= 0.04; L(t, 'P', 'The Prussians storm Plancenoit. Their roundshot is falling on the Charleroi road, the French line of retreat.'); }
              else { st.plaP = 0; st.mF += 0.03; L(t, 'F', 'Plancenoit is retaken. The French right is secure for now.'); }
            }
          } else if (!st.crisis[sec]) {
            st.crisis[sec] = t; st.mA -= 0.15;
            for (const u of hol) toRally(u, [u.x, 0.85]);
            if (atk.includes(by.mg)) { st.guardRes = 'brk'; L(t, 'F', 'The Guard breaks through the Allied right-centre. Wellington’s line is split.'); }
            else L(t, 'F', 'The ' + S.n + ' gives way. French troops are on the crest of Mont-Saint-Jean.');
          }
        }
      }

  }
  function phAfter(t, k) {
      // --- after-combat bookkeeping
      for (const u of U) {
        if (u.role === 'gone' || u.role === 'off') continue;
        const eng_ = u.ft;
        if (u.s !== 'F' && u.sec && (u.role === 'def' || u.role === 'atk') && (u.coh < 0.18 || u.m < 0.25 * u.m0) && !SECT[u.sec].strong) toRally(u, [u.x, u.s === 'P' ? u.y : 0.85]);
        if (u.s === 'P' && u.sec === 'PLA' && u.role === 'atk' && u.coh < 0.2) toRally(u, [2.9, -1.6]);
        u.cap = Math.max(0.3, 0.4 + 0.6 * u.m / u.m0 - u.pen);
        if (!eng_) {
          const rate = u.s === 'F' ? 0.022 : u.s === 'A' ? 0.014 : 0.018;
          if (u.coh < u.cap) u.coh = Math.min(u.cap, u.coh + rate);
          if (u.role === 'ral' && u.coh >= 0.6 && hyp(u.x - u.tx, u.y - u.ty) < 0.05) u.role = 'res';
        }
        if (u.coh < 0) u.coh = 0;
        if (u.m < 0.12 * u.m0 && u.kd !== 'a') { u.role = 'gone'; if (u.sec) { const s = u.sec; u.sec = null; reslot(s); } }
      }
      for (const sec of RIDGE) { let mX = 0, cX = 0, mFe = 0; for (const u of U) if (u.sec === sec && u.eng) { if (u.s === 'A') { mX += u.m; cX += u.m * u.coh; } else if (u.s === 'F') mFe += u.m; } if (mFe > 2000 && mX) { const a = cX / mX; if (a < st.minA) { st.minA = a; st.tMinA = t; } } }
      // crises on the ridge
      for (const sec of RIDGE) if (st.crisis[sec]) {
        let mX = 0, cX = 0; for (const u of U) if (u.sec === sec && u.s === 'A' && engaged(u)) { mX += u.m; cX += u.m * u.coh; }
        let pF = 0, R = 0; const c0 = SECT[sec].d[1];
        for (const u of U) { if (u.sec === sec && engaged(u) && u.s === 'F') pF += u.m * u.q * u.coh;
          else if (u.s === 'A' && u.coh > 0.4 && (u.role === 'res' || u.role === 'def') && hyp(u.x - c0[0], u.y - c0[1]) < 1.3) R += (u.kd === 'c' ? 0.4 : u.kd === 'g' ? 0 : 1) * u.m * u.q * u.coh; }
        if (pF < 600) { st.crisis[sec] = 0; st.mA += 0.04; }
        else if (t - st.crisis[sec] >= 20) {
          const r = R / pF, pr = 1 / (1 + Math.exp(-(Math.log(Math.max(0.01, r)) - PTH) / 0.35)); st.plug = { r, p: pr };
          if (st.dukeHit) st.plug.p *= 0.7;
          if (chance(st.plug.p)) {
            st.plugRes = 'ok'; st.crisis[sec] = 0; st.mA += 0.06;
            for (const u of U) if (u.s === 'F' && u.sec === sec && u.eng) { u.coh -= 0.3; if (u.coh < 0.35) { u.pen += 0.06; toRally(u, SECT[sec].rally); } }
            L(t, 'A', 'Wellington plugs the gap with his last reserves; the line on the ' + SECT[sec].n.toLowerCase().replace('allied ', '') + ' is restored.');
          } else { st.plugRes = 'fail'; st.collapse = t; }
        }
      }
      // morale
      st.casF += casStepF; st.casA += casStepA; st.casP += casStepP;
      st.mF -= 0.55 * casStepF / st.F0; st.mA -= 0.9 * casStepA / st.A0; st.mP -= casStepP / 40000;
      const pEng = U.some(u => u.s === 'P' && engaged(u));
      if (pEng && !st.prussSeen) { st.prussSeen = t; st.mF -= 0.03; st.mA += 0.04; }
      if (pEng) st.mA = Math.min(1, st.mA + 0.0008);
      if (st.hold.PLA === 'P') st.mF -= 0.0035 + (t >= 1200 ? 0.003 : 0);
      if (!st.link && (by.z1.sec === 'LEFT' && engaged(by.z1))) { st.link = t; st.mA += 0.06; st.mF -= 0.05; L(t, 'P', 'Zieten’s vanguard links up with Wellington’s left at Papelotte. Durutte’s men see Prussians where they had been told Grouchy would appear.'); }
      if (st.gArr && !pEng) st.mF = Math.min(1, st.mF + 0.0005);
      // general advance
      if (!st.advance && ((st.guardRes === 'rep' && (pEng || st.mF < 0.45)) || (t >= 1185 && st.mF < 0.45 && st.prussSeen && st.link))) {
        st.advance = t; st.mF -= 0.08; L(t, 'A', 'Wellington raises his hat and waves it towards the French: the whole Allied line advances.');
      }
      if (st.mP < 0.3 && !st.wdP) { st.wdP = t; for (const u of U) if (u.s === 'P' && u.role !== 'off' && u.role !== 'gone') { u.sec = null; u.role = 'wd'; u.tx = 3.6; u.ty = -1.0; } reslot('PLA'); reslot('LEFT'); if (st.hold.PLA === 'P') st.hold.PLA = 'F'; L(t, 'P', 'Badly mauled, the Prussians fall back on Lasne.'); }
      // decisions
      if (!st.out) {
        if (st.collapse) { st.out = 'FD'; st.tOut = t; L(t, 'F', 'Wellington’s army breaks. Its remnants stream back through the Forêt de Soignes towards Brussels.'); }
        else if (st.mA < 0.33) { st.out = 'FV'; st.tOut = t; L(t, 'F', 'Wellington orders a retreat on Brussels; the army falls back in order behind a screen of cavalry.'); }
        else if (st.mF < 0.3 && (st.prussSeen || st.advance || t > 1140)) { st.out = 'CD'; st.tOut = t; L(t, 'A', 'The French army dissolves. "Sauve qui peut!" Only the squares of the Old Guard keep their order.'); }
      }
      if (st.out) {
        if (st.out === 'CD') { for (const u of U) if (u.s === 'F' && u.role !== 'off' && u.role !== 'gone') { if (u.sec) u.sec = null; u.role = 'rout'; u.tx = 0.2 + u.x * 0.15; u.ty = -4.3; if (u.id === 'og') { u.tx = PL.bel[0]; u.ty = PL.bel[1] - 0.15; } } }
        if (st.out === 'FD' || st.out === 'FV') { for (const u of U) if (u.s === 'A' && u.role !== 'off' && u.role !== 'gone') { u.sec = null; u.role = 'wd'; u.tx = u.x * 0.5; u.ty = 2.4; } }
      }
  }
  function phPursuit(t, k) {
      // after the decision: pursuit and occupation
      for (const u of U) {
        if (st.out === 'CD') {
          if (u.s === 'F' && u.role === 'rout') { hurt(u, u.m * (u.id === 'og' ? 0.004 : 0.012)); }
          if (u.s === 'A' && u.role !== 'off' && u.role !== 'gone' && u.role !== 'adv' && u.kd !== 'g') { u.role = 'adv'; u.tx = u.x * 0.8; u.ty = Math.max(-1.3, u.y - 1.2); }
          if (u.s === 'P' && u.role !== 'off' && u.role !== 'gone' && u.role !== 'adv' && u.role !== 'mar') { u.role = 'adv'; u.tx = PL.bel[0] + 0.3 + u.jx * 5; u.ty = PL.bel[1] - 0.4 + u.jy * 5; }
          if (u.id === 'og' && t >= 1260) { u.tx = 0.3; u.ty = -4.3; }
        } else {
          if (u.s === 'F' && (u.role === 'atk' || u.role === 'def' || u.role === 'res') && (u.sec === 'CR' || u.sec === 'CL' || u.sec === 'LHS')) { u.role = 'adv'; u.ty = u.ty + 0.25; }
          if (u.s === 'A' && u.role === 'wd') hurt(u, u.m * (st.out === 'FD' ? 0.008 : 0.002));
        }
      }
      if (st.out === 'CD' && t === Math.max(st.tOut + 60, 1260)) L(t, 'A', 'Wellington and Blücher meet near La Belle Alliance.');
  }
  for (let k = 0; k <= NS; k++) {
    const t = T0 + k * DT;
    casStepF = casStepA = casStepP = 0;
    const done = !!st.out;
    for (const u of U) u.ft = 0;
    for (const s in SECT) st.int[s] = 0;

    phEvents(t, k, done);
    phFrench(t, k, done);
    phAllied(t, k, done);
    phMove(t, k);
    setEng();
    if (!done) { phCombat(t, k); phAfter(t, k); } else phPursuit(t, k);
    if (rec) {
      frames.push({ u: U.map(u => [Math.round(u.x * 1000) / 1000, Math.round(u.y * 1000) / 1000, Math.round(u.m), Math.round(u.coh * 100) / 100, u.role]),
        h: Object.assign({}, st.hold), mF: st.mF, mA: st.mA, mP: st.mP, int: Object.assign({}, st.int), gb: st.gbOn && t >= st.gbSil,
        cas: [Math.round(st.casF), Math.round(st.casA), Math.round(st.casP)], cr: st.crisis.CR || st.crisis.CL });
    }
    if (k % 3 === 0) curve.push([Math.max(0, st.mF), Math.max(0, st.mA)]);
  }
  // classify at dusk
  if (!st.out) {
    st.tOut = T1;
    if (st.hold.PLA === 'P' || st.mF < 0.5 || (st.link && st.prussSeen && st.mF < 0.62)) st.out = 'CV';
    else if (st.mA < 0.42 && st.mF > 0.55) st.out = 'FV';
    else st.out = 'IN';
    if (rec) L(T1, 'k', st.out === 'CV' ? 'Night falls with the French army shaken and the Prussians on its flank. Napoleon orders a withdrawal towards Charleroi.' : st.out === 'FV' ? 'At nightfall Wellington, his centre shattered and the Prussians held off, withdraws towards Brussels.' : 'Night falls on two armies still facing each other across the valley.');
  }
  const res = { out: st.out, tOut: st.tOut, tHou: st.tHou, tLhs: st.tLhs, tPla: st.tPla, tGuard: st.guardT, guard: st.guardRes, link: st.link, gArr: st.gArr,
    gNote, gInf: gInfEta, gCav: gCavEta, fire, zMode, neyMode, union: unionRally, gate: gateOpen, ammo: ammoIn,
    cas: [Math.round(st.casF), Math.round(st.casA), Math.round(st.casP)], mF: st.mF, mA: st.mA, curve, dukeHit: st.dukeHit, collapse: st.collapse, minA: st.minA, tMinA: st.tMinA, gOdds: st.gOdds, mOdds: st.mOdds, plug: st.plug, lhsOdds: st.lhsOdds, plugRes: st.plugRes, gBrk: st.gBrk, mBrk: st.mBrk, tGuard1: st.gEng || st.guardT };
  if (rec) { res.frames = frames; res.log = log.sort((a, b) => a.t - b.t); res.units = U.map(u => ({ id: u.id, n: u.n, s: u.s, nat: u.nat, ty: u.kd, m0: u.m0 })); }
  return res;
}

function many(p, n, seed0, keep) {
  const c = { CD: 0, CV: 0, IN: 0, FV: 0, FD: 0 }; let sc = 0;
  const curves = [], runs = [];
  const h = { hou: 0, lhs: 0, mTry: 0, mBrk: 0, gTry: 0, gBrk: 0, plugTry: 0, plugOk: 0, pla: 0, link: 0, gArr: 0 };
  const tOut = { CD: [], CV: [], IN: [], FV: [], FD: [] };
  const cas = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const seed = (seed0 || 1) + i * 101;
    const r = run(p, { seed });
    c[r.out]++; sc += OUT[r.out].s; curves.push(r.curve); tOut[r.out].push(r.tOut);
    if (r.tHou) h.hou++; if (r.tLhs) h.lhs++; if (r.mOdds) h.mTry++; if (r.mBrk) h.mBrk++; if (r.gOdds) h.gTry++; if (r.gBrk) h.gBrk++;
    if (r.plugRes) h.plugTry++; if (r.plugRes === 'ok') h.plugOk++; if (r.tPla) h.pla++; if (r.link) h.link++; if (r.gArr) h.gArr++;
    cas[0] += r.cas[0]; cas[1] += r.cas[1]; cas[2] += r.cas[2];
    if (keep) runs.push({ seed, out: r.out, tOut: r.tOut });
  }
  const pr = {}; for (const k in c) pr[k] = c[k] / n;
  for (const k in h) h[k] /= n;
  const q = (arr, f) => { if (!arr.length) return null; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
  const band = [];
  const L = curves[0].length;
  for (let j = 0; j < L; j++) {
    const a = curves.map(cv => cv[j][0]), b = curves.map(cv => cv[j][1]);
    band.push([q(a, 0.2), q(a, 0.5), q(a, 0.8), q(b, 0.2), q(b, 0.5), q(b, 0.8)].map(x => Math.round(x * 1000) / 1000));
  }
  const med = {}; for (const k in tOut) med[k] = q(tOut[k], 0.5);
  return { n, c, pr, score: sc / n, pF: pr.FV + pr.FD, band, h, med, cas: cas.map(x => Math.round(x / n)), runs };
}

const api = { run, many, LEVERS, HIST, CMDR, OUT, PL, SECT, ROUTE, OOB, T0, T1, DT, NS, hm };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else G.WSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
