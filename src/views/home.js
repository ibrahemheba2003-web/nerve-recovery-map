import { handSVG } from './hand.js';
export const homeView = () => {
  const demo = {};
  [
    'index_pad_r',
    'index_pad_u',
    'middle_pad_r',
    'middle_pad_u',
    'thumb_pad_r',
    'palm_r',
    'ring_pad_r',
    'thumb_pad_u',
  ].forEach((k, i) => (demo[k] = { l: [1, 1, 2, 1, 2, 2, 1, 0][i] }));
  ['little_pad_r', 'little_pad_u', 'ring_pad_u', 'little_mid'].forEach((k) => (demo[k] = { l: 2 }));
  return (
    '<section class="hero">' +
    '<svg class="bg" aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice">' +
    '<g stroke="#4fe3f0" fill="none" stroke-width=".8">' +
    '<path d="M20 40L140 110L260 60L380 140L520 70M140 110L200 230L330 250L380 140M520 70L580 190L330 250M260 60L330 250"/></g>' +
    '<g fill="#ffb347">' +
    '<circle cx="20" cy="40" r="3"/>' +
    '<circle cx="140" cy="110" r="4"/>' +
    '<circle cx="260" cy="60" r="3"/>' +
    '<circle cx="380" cy="140" r="5"/>' +
    '<circle cx="520" cy="70" r="3"/>' +
    '<circle cx="330" cy="250" r="4"/></g></svg>' +
    '<div class="wrap" style="position:relative"><div>' +
    '<h1>Where sensation returns, nerve territory by nerve territory.</h1>' +
    '<p>After a hand nerve repair, recovery is followed with scattered scores. Nerve Recovery Map records the examination on a standard anatomical hand atlas, so each review can be compared with the last, cell by cell, using the instruments your clinic already has.</p>' +
    '<div class="row">' +
    '<button class="p" data-go="list">Open clinic workspace</button></div></div><div>' +
    handSVG(demo, null, null) +
    '<div class="leg" style="justify-content:center"><span><i style="background:#ff6b6b"></i>Not felt</span><span><i style="background:#ffb347"></i>Reduced</span><span><i style="background:#3ddc97"></i>Normal</span><span><i style="background:#2b4159"></i>Not examined</span></div>' +
    '<p class="muted" style="text-align:center">Illustration with fictional data</p></div></div></section>' +
    '<div class="wrap">' +
    '<h2 style="margin-top:34px">Why this record matters</h2>' +
    '<div class="grid">' +
    '<div class="tile"><b>2.6%</b>of upper-extremity trauma patients were diagnosed with a nerve injury in a large US study.<br><span>Padovano et al., Hand 2022</span></div>' +
    '<div class="tile"><b>88.3%</b>of 5,026 nerve lesions at a European level I trauma centre were in the upper limb.<br><span>Aman et al., J Pers Med 2022</span></div>' +
    '<div class="tile"><b>56 measures</b>of outcome were used across 96 studies in 28 countries, which makes visits and centres hard to compare.<br><span>Systematic review, Neurosurgery 2021</span></div></div>' +
    '<h2 style="margin-top:34px">How a visit works</h2><ol class="steps">' +
    '<li><b>Set up.</b> Mount the device on a stand above the open palm and choose the injured nerve.</li>' +
    '<li><b>Locate.</b> Hold the instrument tip on a point for two seconds; the point and its area name appear.</li>' +
    '<li><b>Record.</b> The clinician confirms the cell and grades it: not felt, reduced or normal, with flags for uncertainty, discordance and pain.</li>' +
    '<li><b>Compare.</b> Each cell is marked improved, worse, no change or not comparable against the previous review.</li></ol>' +
    '<div class="card" id="safety">' +
    '<h3>Safety and privacy</h3>' +
    '<p>The device documents what the clinician finds; the clinician decides. It does not measure stimulus force, diagnose, grade recovery or recommend surgery. This prototype has not been tested on patients and is not a medical device or cleared for clinical use.</p>' +
    '<p class="muted">Data is stored only in this browser and is never sent to a server. Hand tracking runs in the browser. Only anatomical cell levels are saved, not photographs. Browser storage can be lost, so export a backup. Use fictional or de-identified codes until your institution approves use.</p></div></div>'
  );
};
