# Intended use and open decisions

The prototype records synthetic observations on a palmar reference map over time. It does not diagnose, grade nerve regeneration, predict recovery, measure stimulus pressure, establish treatment benefit or guide clinical decisions. Neither clinical validation nor SFDA clearance nor compliance with privacy requirements is established.

## Source review

The fork at PR #1 commit `1ef66af` supplied the application and tests. The uploaded English project brief describes a proposed clinical workflow and unresolved research questions. The Arabic physician statement supports further evaluation of spatial documentation and calls for camera accuracy testing, a uniform stimulus and response protocol, repeated and between-examiner testing against existing methods, and privacy and ethics review. It explicitly withholds clinical endorsement. The original documents and personal details are excluded from the public build.

The uploaded HTML is an older wrist-following experiment with a half-second dwell. The separate 16-page audit and delivery plan proposes engineering heuristics, milestones and competition material. Neither establishes accuracy. The current design follows the updated brief with a two-second continuous hold, no planned sites in an exam, deliberate hand lock and confirmation, raw structured responses and no photographs. No additional signed protocol, performance study, advisor consent or regulatory opinion was supplied.

## Clinical decisions requiring expert approval

| Decision | Demonstration behavior | Review needed |
|---|---|---|
| Stimulus and response | Quick touch or cotton relative to a reference. SWM records one filament marking and nominal grams with reported detection or absence. Untested is distinct. | Hand specialists must define stimulus delivery, reference suitability, response wording in both languages, calibration, repetitions, discordance handling and any threshold protocol. Entry fields do not verify that the filament marking and force correspond. |
| Anatomical coverage | 23 approximate palmar regions, split pads, median, ulnar and mixed labels. Thenar and hypothenar observations can depend on injury level. | Confirm sites, territory boundaries and overlap, side orientation, effects of repair level and when mapping is unsafe or uninterpretable. No dorsal or radial nerve exam. |
| Matching | Same file, hand, region, protocol version, method of stimulation, reference and SWM parameters. Both sites must have an observation. Discordance, mislocalization, uncertainty and untested sites exclude the pair. Pain and allodynia stay visible as independent flags. | Decide if pain should exclude observations, which comparisons make sense, appropriate baseline and interval, and acceptable spatial error. No default clinical baseline or change threshold is assumed. |
| Validation and governance | Synthetic examples only. No credentials, encryption or clinical deployment controls. | Establish informed consent and ethics oversight, Saudi privacy obligations, data retention and security controls, and intended-use classification with competent reviewers before any human study or clinical use. |

## Engineering limits

- An unmirrored palmar view and open fingers are assumed. Wrist-to-middle direction defines the longitudinal axis. Knuckle ordering sets the transverse sign. Distances are in palm widths. The atlas estimates distal-pad direction locally and uses interpolated or averaged anchors elsewhere. It cannot see actual skin boundaries. Manual entries and corrected locations use reference centers. Coordinates in backups use `x` for u and `y` for v.
- The lock checks orientation, classification consistency, scale, palm displacement and normalized shape against both the initial and last accepted hand. It is transient tracking, never identity verification. Similar or occluded hands could still be confused. Raw frames and full signatures are not persisted.
- The 0.8 handedness score gate, 350 ms gap, 0.045 palm-width dwell tolerance, 0.09 palm-width pair tolerance and other geometric thresholds are engineering choices. The stored finger score is the smaller handedness classification score, not a calibrated likelihood of location, identity or contact. The second fingertip is a proxy. No pen tip, filament tracking, pressure sensing, microphone, voice recognition or AI training is included.
- Compare camera placement against known targets under variable lighting, camera angles, hand sizes, movement, occlusions and devices. Measure false proposals, misses, hand switches, localization error, latency and repeated placements before any accuracy statement. Separately assess between-examiner and repeat-visit agreement against appropriate reference tools under an approved protocol. No acceptance limits or study results are claimed.
