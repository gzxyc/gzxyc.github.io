/**
 * 品类上下文句库
 *
 * 作用：真实特征不足 3 条时补足版面。
 * 铁律：只写「这一品类普遍如此」的判断，绝不写「这件商品如何」的未经核实断言。
 * 所以这里没有一句提到 USB-C、蓝牙版本、快充协议这类具体接口/能力。
 *
 * 键：先找 `品类:类型`，找不到回落 `品类`。
 * 句中的 {D} 会替换成商品专属标识；不含 {D} 的句子允许在同类商品间共用（正常编辑重复）。
 */

const CONTEXT = {
  'tws-earbuds': {
    pros: [
      'True wireless removes the cable between the buds; the case is the only thing that needs charging.',
      'Ear tips decide fit and isolation far more than the driver spec does, and most sets ship several sizes.',
      'On-bud controls handle play, pause and calls, so the phone can stay in a pocket.',
      'A charging case means the buds top up between uses instead of living on a cable.',
      'Replacement tips and single buds are widely available, so a lost one is not the end of the set.'
    ],
    cons: [
      'Advertised playtime is usually measured at moderate volume; real-world use runs shorter.',
      'Battery cells in buds degrade over two to three years, which is the practical lifespan of this class.',
      'Multipoint pairing between two devices at once is rarely included at this price.'
    ]
  },
  'smart-watches': {
    pros: [
      'A watch keeps notifications off the phone screen, which is the main reason people keep wearing one.',
      'Step and sleep tracking work passively — no manual logging, no app to open.',
      'Straps are interchangeable on most models, so the look can change without a new watch.',
      'Charging once or twice a week is the realistic cadence for this class, not nightly.',
      'It doubles as a discreet way to check messages in a meeting.'
    ],
    cons: [
      'Health metrics from wrist optical sensors are directional, not clinical — treat trends as trends.',
      'Third-party app support is thin compared with a phone, so do not buy it for a specific app.',
      'The screen is small enough that long messages are easier to read on the phone.'
    ]
  },
  'smart-watches:kids': {
    pros: [
      'A kids watch keeps calling and location in one device instead of handing over a phone.',
      'Geo-fence alerts tell a parent when the child leaves a set area, which is the feature that earns its place.',
      'The interface is simplified on purpose, so a child can answer a call without help.'
    ],
    cons: [
      'Kids watches usually need their own SIM or eSIM plan, which adds a monthly cost.',
      'Battery life is short because location and calling run continuously.',
      'Build quality has to survive being dropped — check the warranty terms.'
    ]
  },
  'power-banks': {
    pros: [
      'Advertised capacity is cell capacity, so a 10,000mAh pack delivers roughly one solid phone charge.',
      'A charge-level gauge means you know what is left without plugging something in to find out.',
      'Packs hold their charge for months unused, which is the point of keeping one in a bag.',
      'Airline carry-on limits are set in watt-hours, and most packs in this size band clear them.'
    ],
    cons: [
      'Usable output is roughly 60–70% of the printed capacity once conversion loss is counted.',
      'Recharging a large pack from empty takes hours, so it is an overnight job rather than a quick one.',
      'Cells lose capacity after a few hundred cycles; a pack is a consumable, not a permanent fixture.'
    ]
  },
  'phone-cases': {
    pros: [
      'A case is the cheapest insurance on a phone — far cheaper than a screen replacement.',
      'Raised lips around the camera and display are what stop scratches when the phone is face down.',
      'Grippy edges matter more than thickness for drop protection in real use.'
    ],
    cons: [
      'Any case adds bulk, and the protective ones add noticeable bulk.',
      'Clear shells yellow with UV exposure unless they are explicitly treated against it.',
      'Wireless charging can slow or stop through thick cases.'
    ]
  },
  'phone-cases:protector': {
    pros: [
      'Tempered glass takes the impact instead of the display, and it is replaceable.',
      'A screen protector preserves resale value by keeping the original glass unmarked.',
      'Lens protectors matter more than they sound — camera glass is expensive to replace.'
    ],
    cons: [
      'Installation is where these fail: dust under the glass means bubbles that will not come out.',
      'Cheap glass distorts the front camera and softens photos.',
      'Oleophobic coatings wear off within months on budget protectors.'
    ]
  },
  'chargers': {
    pros: [
      'One good charger replaces the drawer of mismatched bricks everyone accumulates.',
      'Fast charging is negotiated between charger, cable and phone — the weakest link sets the speed.',
      'A compact brick lives in a bag without being noticed, which is most of the value.'
    ],
    cons: [
      'Cable rating caps charger rating: a basic cable will hold a fast charger below its output.',
      'Multi-port bricks share their total output, so plugging in a second device slows the first.',
      'Cheap chargers skimp on isolation and heat management, which is where failures start.'
    ]
  },
  'keyboards': {
    pros: [
      'A mechanical board gives a defined actuation point, which is what makes typing feel crisp.',
      'Keycaps and switches are the two things that change feel most, and both are replaceable on most boards.',
      'A standard layout means no relearning — the keys land where your fingers expect them.'
    ],
    cons: [
      'Mechanical boards are louder than laptop keyboards, which matters in a shared room.',
      'Weight and height mean it is a desk object, not something you carry daily.',
      'Cheap stabilisers rattle on the long keys unless they are tuned.'
    ]
  },
  'speakers': {
    pros: [
      'Portable speakers trade absolute fidelity for being where you actually are.',
      'Bass extension is limited by cabinet volume — physics, not tuning, sets the floor.',
      'Battery runtime is the spec that decides whether it comes to the beach or stays home.'
    ],
    cons: [
      'Small cabinets cannot produce deep bass regardless of the wattage printed on the box.',
      'Bluetooth compresses the signal, so wired input is still better for critical listening.',
      'Runtime drops fast at high volume, which is exactly when you want it.'
    ]
  },
  'smart-home': {
    pros: [
      'Scheduling is the feature that makes automation worthwhile — the device runs whether you remember or not.',
      'Scenes group several devices under one command, which is the actual convenience.',
      'Most of this category works over ordinary Wi-Fi, so no hub is required to start.'
    ],
    cons: [
      'Vendor apps are the weakest part of budget smart home gear, and they are not optional.',
      'Most budget devices only join 2.4GHz Wi-Fi, which trips up a lot of first-time setups.',
      'Cloud dependence means an internet outage takes the automation with it.'
    ]
  },
  'car-accessories': {
    pros: [
      'In-car accessories earn their place by removing one specific daily annoyance.',
      'Anything that mounts or stores has to fit the car it goes in, so sizing matters more than features.',
      'Most of this category installs without tools and moves between vehicles.'
    ],
    cons: [
      'Fitment varies by vehicle model, so dimensions matter more than the product photos suggest.',
      'Cabin heat degrades adhesives and plastics faster than indoor use does.',
      'Cigarette-lighter and USB-C power differ by car — confirm the port type before ordering.'
    ]
  },
  'car-accessories:dashcam': {
    pros: [
      'Footage is only useful if the plate is legible, which is why resolution matters more than features.',
      'Loop recording means the card fills and overwrites rather than stopping.',
      'A dashcam settles disputes that would otherwise be one word against another.'
    ],
    cons: [
      'Parking-mode recording needs a hardwire kit that is almost never in the box.',
      'Cards wear out from constant writing; use a high-endurance card and expect to replace it.',
      'Heat soaking in a parked car is the usual cause of early failure.'
    ]
  },
  'car-accessories:vacuum': {
    pros: [
      'A cordless vacuum that lives in the car gets used; a mains one in the garage does not.',
      'Crevice tools are what actually reach seat rails and console gaps.',
      'Suction is measured in airflow, not in the marketing watts on the box.'
    ],
    cons: [
      'Cordless suction is weaker than a mains vacuum — it is for crumbs and sand, not a full valet.',
      'Runtime is short at full power, so work in sections.',
      'Filters clog quickly and need washing, or suction drops off within weeks.'
    ]
  },
  'car-accessories:purifier': {
    pros: [
      'Cabin air quality improves most on short trips with recirculation on, which is when filtration matters.',
      'A 12V purifier runs off the socket without extra wiring.',
      'Odour removal is the benefit people notice first, ahead of particulates.'
    ],
    cons: [
      'Filters are consumables and are rarely stocked locally — check availability before buying.',
      'Airflow from a small unit is limited relative to cabin volume.',
      'Fan noise at higher speeds is noticeable in a quiet cabin.'
    ]
  },
  'car-accessories:tpms': {
    pros: [
      'Tyre pressure drifts slowly and silently, so a display catches a slow puncture before a blowout.',
      'Pressure readouts beat guessing at a forecourt gauge.',
      'Cold-weather pressure drops are the most common cause of avoidable tyre wear.'
    ],
    cons: [
      'Cap-style sensors can be stolen or lost, unlike in-valve ones.',
      'Wireless range and battery life in the sensors limit how long they last.',
      'Readings lag in very cold weather until the sensors wake.'
    ]
  },
  'gaming': {
    pros: [
      'Input latency is the spec that separates competitive gear from cosmetic gear.',
      'Anything that sits between you and the game has to be comfortable for hours, not minutes.',
      'Standard connectors mean it works with the platform it is sold for without an adapter.'
    ],
    cons: [
      'Software support is the usual weak point in this category — check the config app is still maintained.',
      'RGB and aggressive styling divide opinion in a shared living room.',
      'Cheap peripherals fail at the connector or the switch, not the headline feature.'
    ]
  },
  'gaming:cushion': {
    pros: [
      'A cushion is the cheapest ergonomic fix before replacing the whole chair.',
      'Memory foam redistributes pressure rather than simply adding padding.',
      'Long sessions are where tailbone and lower-back pressure actually shows up.'
    ],
    cons: [
      'It will not fix a chair with a broken tilt mechanism, only the seat surface.',
      'A cushion raises seat height, which can throw off desk and monitor alignment.',
      'Memory foam compresses and loses support after a year or two of daily use.'
    ]
  },
  'gaming:fan': {
    pros: [
      'Airflow is what keeps sustained clocks stable; RGB is optional on top.',
      'PWM control lets the fans idle quietly instead of running flat out.',
      'A three-fan kit moves real air through a case rather than stirring it.'
    ],
    cons: [
      'Fan noise at full speed is noticeable — expect to run below maximum for a quiet room.',
      'Static pressure matters more than airflow through a restrictive front panel or radiator.',
      'Cable clutter from three fans is a real part of the install.'
    ]
  },
  'gaming:mic': {
    pros: [
      'A USB condenser needs no audio interface — it goes straight into a PC and records.',
      'Cardioid pickup rejects the room behind the mic, which is most of what causes echo.',
      'A boom arm and shock mount in the box saves buying them separately.'
    ],
    cons: [
      'A condenser picks up room echo, so it works best with soft furnishing behind you.',
      'USB mics rarely offer the gain control a proper interface does.',
      'Background noise rejection is limited without a dynamic capsule or processing.'
    ]
  },
  'gaming:pad': {
    pros: [
      'A large surface means low-sensitivity aiming no longer runs off the edge mid-flick.',
      'A stitched edge stops the cloth fraying, which is how most mats die.',
      'A non-slip base matters more than the print — a sliding mat ruins tracking.'
    ],
    cons: [
      'A large mat needs a desk deep enough to hold it.',
      'Cloth surfaces pick up dust and slow down over time; they are not washable forever.',
      'Printed graphics fade with cleaning.'
    ]
  },
  'gaming:controller': {
    pros: [
      'Full-size sticks and triggers are what separate a real controller from a phone clip-on.',
      'Hall-effect sticks remove the drift that kills standard analogue sticks.',
      'A wired connection removes input lag and battery anxiety in equal measure.'
    ],
    cons: [
      'Platform compatibility is generation-specific — check yours before buying.',
      'Third-party controllers rarely get the same firmware support as first-party ones.',
      'Back buttons and macros take time to learn, and are easy to mis-map.'
    ]
  },
  'gaming:headset': {
    pros: [
      'A boom mic close to the mouth beats any headphone mic for voice chat.',
      'Virtual surround gives positional cues in shooters that plain stereo does not.',
      'Closed-back cups keep game audio out of the room.'
    ],
    cons: [
      'Virtual surround needs the vendor software installed before it does anything.',
      'Clamping force becomes uncomfortable after a couple of hours on cheaper headsets.',
      'Faux leather ear pads flake within a year or two of regular use.'
    ]
  },
  'gaming:keypad': {
    pros: [
      'A one-handed layout frees the other hand for the mouse.',
      'Dedicated keys beat reaching across a full board mid-fight.',
      'Mechanical switches give a defined actuation point, which matters at speed.'
    ],
    cons: [
      'A one-handed layout means relearning muscle memory for the first week.',
      'It adds desk footprint next to an existing keyboard.',
      'Macro software is often Windows-only.'
    ]
  },
  'wearables': {
    pros: [
      'The value of a tracker comes from wearing it consistently, not from the spec sheet.',
      'Passive tracking is the point — nothing to log, nothing to remember.',
      'Trends over weeks are more useful than any single day of data.'
    ],
    cons: [
      'Optical sensors are directional, not clinical — treat the numbers as trends.',
      'Battery life decides whether it gets worn overnight, which decides whether sleep data exists.',
      'Companion apps vary widely in quality and privacy handling.'
    ]
  },
  'wearables:ring': {
    pros: [
      'A ring can be worn overnight without the strap discomfort that stops people tracking sleep.',
      'No screen means no distraction and no reason to take it off.',
      'Ring sizing is measured with a sizing kit, so the fit is deliberate.'
    ],
    cons: [
      'Sizing is unforgiving — a ring that is slightly off is unwearable.',
      'Charging requires removing it, so a charge window has to be built into the routine.',
      'Finger-based sensors are sensitive to how tightly it sits.'
    ]
  },
  'wearables:scale': {
    pros: [
      'Body composition beyond weight is the reason to buy a smart scale at all.',
      'Trend lines over weeks are what matter; single readings are noise.',
      'Bluetooth sync saves logging by hand.'
    ],
    cons: [
      'Body-fat estimates drift with hydration, so weigh under the same conditions.',
      'Readings depend on bare feet and a hard, level floor.',
      'Multi-user recognition is unreliable when two people weigh similarly.'
    ]
  },
  'wearables:bottle': {
    pros: [
      'A hydration reminder only works when it is on the bottle you already carry.',
      'Glow reminders are more effective than notifications buried in a phone.',
      'Tracking intake is the part people underestimate until they try it.'
    ],
    cons: [
      'The bottle itself has to be pleasant to drink from, or the tracking is moot.',
      'Battery and app sync add maintenance to something that should be simple.',
      'Hand washing is limited around the electronics.'
    ]
  },
  'wearables:posture': {
    pros: [
      'Posture feedback has to be worn to work, and a brace is wearable in a way a reminder is not.',
      'Vibration prompts correct in the moment rather than after the fact.',
      'Awareness is most of the fix — most people do not notice they are slumping.'
    ],
    cons: [
      'Passive support can weaken the muscles it is meant to train if worn constantly.',
      'Comfort under clothing is the usual reason people stop wearing them.',
      'Charging and calibration add friction to a device you must wear daily.'
    ]
  },
  'wearables:ems': {
    pros: [
      'Passive stimulation is aimed at recovery and tone, not at replacing a workout.',
      'Adjustable intensity lets you start below the discomfort threshold.',
      'It is usable while sitting, which is when most people actually have time.'
    ],
    cons: [
      'Results are modest compared with actual resistance training.',
      'Placement matters — pads in the wrong spot stimulate the wrong muscle group.',
      'Not suitable for people with pacemakers or during pregnancy.'
    ]
  },
  'wearables:rope': {
    pros: [
      'Counting is handled for you, which removes the main reason people stop skipping.',
      'A cordless rope needs far less ceiling height than a standard one.',
      'The counter makes progress visible, which is what sustains the habit.'
    ],
    cons: [
      'Cordless ropes feel different from a real rope and change the movement.',
      'Cordless weights can fly off if the handle attachment loosens.',
      'The counting sensor can over-count on fast, sloppy reps.'
    ]
  },
  'wearables:band': {
    pros: [
      'A band is the lightest way to get continuous heart rate and sleep data.',
      'Week-long battery means it is worn overnight, which is where sleep data comes from.',
      'A slim band does not look like a smartwatch, which some people prefer.'
    ],
    cons: [
      'Small screens make notifications a glance rather than a read.',
      'Straps and charging cradles are proprietary and easy to lose.',
      'Advanced metrics often sit behind a subscription.'
    ]
  },
  'wearables:mask': {
    pros: [
      'Built-in audio means you can lie down with a podcast and nothing in your ears.',
      'Blocking light is the single most effective sleep aid you can buy.',
      'A flat speaker keeps the ear canal clear for side sleepers.'
    ],
    cons: [
      'Audio quality is for speech and podcasts, not music.',
      'Battery life limits it to one night per charge.',
      'Fit around the nose decides whether light leaks in.'
    ]
  },
  'wearables:clip': {
    pros: [
      'A clip is worn on the waistband, where step counting is more accurate than at the wrist.',
      'No screen means no distraction and no reason to check it constantly.',
      'It disappears under clothing, which is why some people prefer it to a watch.'
    ],
    cons: [
      'Clips get lost, and there is no strap to keep them attached.',
      'Without a screen, you need the app to read anything.',
      'Step-only tracking leaves out heart rate and sleep entirely.'
    ]
  },
  'gadgets': {
    pros: [
      'Single-purpose tools usually do their one job better than a multi-function compromise.',
      'The appeal of this category is solving a specific problem that nothing else quite covers.',
      'Most of it runs on USB power, so it travels without a dedicated charger.'
    ],
    cons: [
      'Support and firmware updates are thin at this price — buy it for what it does today.',
      'Build quality varies enormously between units of the same listing.',
      'Novelty wears off; judge whether you will still use it in six months.'
    ]
  },
  'gadgets:projector': {
    pros: [
      'A projector turns any blank wall into a screen, which no TV can do.',
      'A short throw lets it fill a wall from close to the sofa.',
      'Portability is the whole point — it packs into a bag and sets up in minutes.'
    ],
    cons: [
      'Brightness is the limiting factor on budget projectors — expect a dim room, not a lit one.',
      'Fan noise is audible during quiet scenes.',
      'Focus and keystone need re-adjusting every time it moves.'
    ]
  },
  'gadgets:gimbal': {
    pros: [
      'Three-axis stabilisation is the difference between usable walking footage and unusable shake.',
      'A gimbal turns a phone into a credible video camera.',
      'Folding designs mean it fits in a jacket pocket rather than a case.'
    ],
    cons: [
      'Balancing the phone before each shoot is a chore, not optional.',
      'Battery life is measured in hours, and cold weather cuts it further.',
      'The app is required for most advanced modes, which locks you to the vendor.'
    ]
  },
  'gadgets:drone': {
    pros: [
      'Folding to pocket size is the only way a drone actually travels with you.',
      'Aerial footage is a perspective you cannot get any other way.',
      'GPS hold and return-to-home make it far easier to fly than older models.'
    ],
    cons: [
      'Check local registration rules first; sub-250g classes differ by country.',
      'Wind over about 20km/h makes small drones unflyable.',
      'Battery life is short, so spare cells are effectively mandatory.'
    ]
  },
  'gadgets:translator': {
    pros: [
      'Offline translation covers the situations where you have no data, which is most of travel.',
      'Speech-to-speech is far more useful than typing into a translation app.',
      'Two-way conversation mode is the format that actually works at a counter.'
    ],
    cons: [
      'Accuracy drops in noisy rooms and with regional dialects.',
      'Offline packs cover fewer languages and phrases than the online mode.',
      'It is an aid, not a substitute for learning basic phrases.'
    ]
  },
  'gadgets:printer': {
    pros: [
      'Thermal printing needs no ink, so it still works after months in a drawer.',
      'Receipt-sized prints are ideal for labels, notes and lists.',
      'Bluetooth pairing means it prints from a phone with no driver.'
    ],
    cons: [
      'Thermal paper fades within a year or two, so keep digital copies of anything that matters.',
      'Print width is narrow, which rules out anything long-form.',
      'Paper rolls are a recurring cost and are not stocked everywhere.'
    ]
  },
  'gadgets:microscope': {
    pros: [
      'Enough magnification for PCB inspection and coin or stamp checking.',
      'Wi-Fi or USB output means the image goes to a screen instead of an eyepiece.',
      'Digital capture lets you compare and record, which an optical scope cannot.'
    ],
    cons: [
      'Depth of field is shallow at high magnification, so the subject must be flat and still.',
      'Lighting is usually the limiting factor on detail.',
      'Software support is often the weakest part of the package.'
    ]
  },
  'gadgets:laser': {
    pros: [
      'Laser measurement is faster and more repeatable than a tape for room dimensions.',
      'One person can measure a room alone, which a tape makes awkward.',
      'Area and volume calculations save the arithmetic.'
    ],
    cons: [
      'Accuracy degrades on bright, reflective or soft surfaces.',
      'Outdoor range claims assume a target that reflects well.',
      'It cannot measure around obstacles the way a tape can.'
    ]
  },
  'gadgets:fan': {
    pros: [
      'A neck fan leaves both hands free, which is why it beats a handheld.',
      'Blowing air across the neck cools more effectively than across the face.',
      'Rechargeable batteries mean it works away from a socket.'
    ],
    cons: [
      'Airflow from a small fan is gentle — it is comfort, not air conditioning.',
      'Noise is audible to anyone sitting next to you.',
      'Hair can catch in exposed blades on cheaper designs.'
    ]
  },
  'gadgets:collar': {
    pros: [
      'Remote correction without a lead is the point for off-leash training.',
      'Adjustable levels let you start far below the maximum.',
      'Range is usually far beyond what a shout covers.'
    ],
    cons: [
      'Aversive training tools require correct use — consult a trainer before starting.',
      'Fit must be checked daily to avoid pressure sores.',
      'Battery life and charging add a routine to the training.'
    ]
  },
  'gadgets:camera': {
    pros: [
      'Instant prints are the appeal — something physical in a minute.',
      'A dedicated camera changes how people pose compared with a phone.',
      'Thermal printing needs no ink, so it works anywhere.'
    ],
    cons: [
      'Paper or film is a per-shot cost, so budget for refills.',
      'Print quality is low by phone standards — it is for fun, not archives.',
      'Image quality from a small sensor drops badly indoors.'
    ]
  },
  'smart-home:strip': {
    pros: [
      'Accent lighting behind a desk or under a shelf is the cheapest way to change a room.',
      'Cuttable strips fit an exact run length, so there is no excess to hide.',
      'Scene control changes colour temperature without a new fixture.'
    ],
    cons: [
      'Adhesive backing rarely holds on painted or textured surfaces — plan on clips.',
      'Cheap strips show individual LEDs through a diffuser at close range.',
      'Power injection is needed for long runs or the far end dims.'
    ]
  },
  'smart-home:bulb': {
    pros: [
      'A screw-in bulb is the lowest-commitment way to try home automation.',
      'Colour temperature control matters more than RGB in daily use.',
      'Scheduling a lamp makes an empty house look occupied.'
    ],
    cons: [
      'Wi-Fi bulbs drop off the network more often than wired smart switches.',
      'Dimming at low levels often flickers on budget bulbs.',
      'Physical switches cut the smart function entirely.'
    ]
  },
  'smart-home:plug': {
    pros: [
      'A smart plug makes an ordinary appliance schedulable without replacing it.',
      'Usage monitoring is what turns a plug into an energy diagnostic.',
      'It is the least invasive automation device there is.'
    ],
    cons: [
      'Plug body size can block the second socket on a tight strip.',
      'Most plugs are rated well below a 16A load — check before using heaters.',
      'Local control is lost when the cloud goes down.'
    ]
  },
  'smart-home:camera': {
    pros: [
      'Live view plus motion alerts from a phone is the core value.',
      'Two-way audio lets you talk to a delivery driver from anywhere.',
      'Local card storage avoids a subscription on some models.'
    ],
    cons: [
      'Local storage is rarely included, so assume a cloud plan for anything beyond live view.',
      'Night vision range is shorter than the marketing implies.',
      'Privacy is a real consideration — check where footage is stored.'
    ]
  },
  'smart-home:doorbell': {
    pros: [
      'A doorbell camera answers the door before you get up.',
      'Motion zones cut alerts down to the ones that matter.',
      'Battery or wired options mean it fits most front doors.'
    ],
    cons: [
      'Chime hardware is often sold separately.',
      'Battery models need recharging, which is a monthly chore.',
      'Footage storage is usually a subscription.'
    ]
  },
  'smart-home:curtain': {
    pros: [
      'Motorising curtains is the automation people notice most.',
      'Opening on a schedule wakes a room with light rather than an alarm.',
      'It works with existing rails on many models, so no new hardware.'
    ],
    cons: [
      'Rail compatibility must be checked before ordering.',
      'Motor noise in a bedroom is louder than expected.',
      'Solar or battery options trade power for reliability.'
    ]
  },
  'smart-home:sensor': {
    pros: [
      'A motion sensor turns lighting from switched to anticipatory.',
      'Battery sensors need no wiring, which means no electrician.',
      'It is the cheapest way to make a hallway feel different.'
    ],
    cons: [
      'Detection range and angle are usually narrower than claimed.',
      'PIR sensors trigger on pets as readily as on people.',
      'Battery changes sneak up; set a reminder.'
    ]
  },
  'smart-home:lamp': {
    pros: [
      'Ambient lighting is the fastest way to change how a room feels.',
      'A dedicated fixture beats a bulb for light direction and diffusion.',
      'Scene control means one lamp can serve work and evening.'
    ],
    cons: [
      'Vendor apps are the weak point, and they are not optional.',
      'Brightness at the top end is usually modest.',
      'Setup depends on 2.4GHz Wi-Fi on most budget units.'
    ]
  },
  'chargers:cable': {
    pros: [
      'Cable rating caps charge speed: a 100W cable is what lets a 100W brick do its job.',
      'Braided jackets survive the strain point at the connector far better than rubber.',
      'Length decides whether it reaches the sofa, not just the desk.'
    ],
    cons: [
      'Strain relief at the connector is the usual failure point — coil it loosely.',
      'Fast-charge speed depends on the cable being e-marked, not just thick.',
      'Multi-packs often have inconsistent quality between units.'
    ]
  },
  'chargers:pad': {
    pros: [
      'A pad removes the daily plug-in ritual, which is the whole reason people keep using one.',
      'Magnetic alignment puts the coil in the right spot every time.',
      'It doubles as a stand for glancing at notifications.'
    ],
    cons: [
      'A pad charges slower than a cable and needs the phone placed squarely.',
      'Thick cases can slow or stop wireless charging entirely.',
      'Heat build-up shortens battery life over years of nightly use.'
    ]
  },
  'chargers:station': {
    pros: [
      'Phone, watch and earbuds charging in one place collapses three cables into one.',
      'A stand keeps the phone visible at a usable angle while it charges.',
      'It tidies a bedside table more than it adds features.'
    ],
    cons: [
      'A multi-device stand is a desk object — it is not something you pack for a trip.',
      'Shared output means the phone charges slower with everything else connected.',
      'Proprietary watch charging limits which models work.'
    ]
  },
  'chargers:car': {
    pros: [
      'A car charger lives in the socket, so it is never left at home.',
      'Two ports cover a driver and a passenger without a fight.',
      'Fast-charge support matters most on short trips, which is when you need it.'
    ],
    cons: [
      'Socket fit varies — some adapters sit loose in older cars.',
      'Engine-off power depends on the car, so charging may stop with the ignition.',
      'Cheap units whine audibly through the audio system.'
    ]
  },
  'keyboards:keycaps': {
    pros: [
      'Keycaps are the cheapest way to change how a board feels and sounds.',
      'Dye-sublimated legends sit inside the plastic rather than on top.',
      'A different profile changes typing feel more than most people expect.'
    ],
    cons: [
      'Compatibility depends on layout and stabiliser spacing — check the bottom row.',
      'A full set rarely covers every non-standard key on an unusual board.',
      'Thick PBT can bind on some switch housings.'
    ]
  },
  'keyboards:keypad': {
    pros: [
      'A dedicated keypad puts the numbers under one hand.',
      'It frees desk space compared with a full-size board.',
      'Useful for spreadsheets, CAD and anything numeric.'
    ],
    cons: [
      'It adds desk footprint next to an existing keyboard.',
      'Layouts vary — some keypads drop the operators.',
      'Cheap ones rattle on the larger keys unless stabilisers are tuned.'
    ]
  },
  'speakers:shower': {
    pros: [
      'A suction mount puts it at ear height in the shower.',
      'Water resistance is the whole point — check the IP rating first.',
      'Battery life covers several showers between charges.'
    ],
    cons: [
      'Suction cups lose grip on tiled surfaces over time.',
      'Steam and heat shorten the life of any sealed speaker.',
      'Volume is limited by size — it is for one room, not a party.'
    ]
  },
  'speakers:retro': {
    pros: [
      'A retro cabinet is furniture rather than a gadget, which is the appeal.',
      'FM radio adds a source that does not need a phone.',
      'It looks deliberate on a shelf instead of hidden away.'
    ],
    cons: [
      'The cabinet is bulky — plan shelf space for it.',
      'Retro styling dates faster than a plain speaker.',
      'FM reception indoors is hit or miss.'
    ]
  },
  'speakers:party': {
    pros: [
      'Output and bass are what a party speaker is for, and wattage is the honest indicator.',
      'Reactive lighting is most of the appeal after dark.',
      'Inputs beyond Bluetooth (TF, aux, mic) keep it useful at a gathering.'
    ],
    cons: [
      'Battery runtime drops fast at party volume.',
      'Size and weight make it a car boot item, not a backpack one.',
      'Bass-heavy tuning sacrifices vocal clarity.'
    ]
  },
  'speakers:solar': {
    pros: [
      'Solar charging keeps it going outdoors without a cable run.',
      'A rugged shell is the point for camping and beach use.',
      'Battery plus panel means it can sit out for days.'
    ],
    cons: [
      'Solar top-up is slow — treat it as a trickle, not a charge.',
      'Panel area limits output far more than the marketing suggests.',
      'Heat in direct sun degrades the battery faster.'
    ]
  },
  'speakers:smart': {
    pros: [
      'Voice control is genuinely useful hands-free, which is the whole premise.',
      'It doubles as a home automation hub for compatible devices.',
      'Always-listening means no app to open before asking something.'
    ],
    cons: [
      'Microphone privacy is a legitimate concern — check the mute control.',
      'Sound quality usually trails a dedicated speaker at the same price.',
      'Feature sets vary by region and account.'
    ]
  },
  'speakers:bone': {
    pros: [
      'Bone conduction keeps the ear canal open, which is safer for cycling and running.',
      'A clip-on format means it goes where you go.',
      'You can hear traffic and your audio at the same time.'
    ],
    cons: [
      'Bass is limited by the conduction method — that is physics, not tuning.',
      'Volume needs to be higher outdoors, which leaks sound.',
      'Vibration at high volume tickles.'
    ]
  },
  'car-accessories:mount': {
    pros: [
      'A mount keeps navigation in the eyeline instead of on a lap.',
      'Magnetic docking makes one-handed placement possible.',
      'Vent, dash and windscreen options mean one will fit most cars.'
    ],
    cons: [
      'Fitment varies by vent and dashboard shape — check before ordering.',
      'Vent clips can stress or break brittle vent slats.',
      'Strong magnets can interfere with some phone compasses.'
    ]
  },
  'car-accessories:organizer': {
    pros: [
      'Storage that fits the car is what stops the boot becoming a pile.',
      'Folding flat when empty returns the space when you need it.',
      'Divide compartments are what make it usable, not just a box.'
    ],
    cons: [
      'Boot dimensions differ between models — measure before ordering.',
      'Soft-sided organisers collapse under heavy loads.',
      'Lids and handles are the first things to fail.'
    ]
  },
  'car-accessories:light': {
    pros: [
      'Ambient lighting changes the cabin feel for very little money.',
      'App control means colour without a wiring job.',
      'Hidden strips avoid the tacked-on look of stick-on LEDs.'
    ],
    cons: [
      'Routing cable under trim is fiddly and varies by car.',
      'Cheap strips show individual LEDs rather than an even glow.',
      'Adhesive fails in a hot cabin.'
    ]
  },
  'phone-cases:wallet': {
    pros: [
      'Card slots and a stand replace a separate wallet.',
      'A flip cover protects the screen without a separate protector.',
      'Magnetic closure keeps it shut in a bag.'
    ],
    cons: [
      'It adds noticeable bulk to a pocket.',
      'Cards against the phone body can demagnetise strip cards over time.',
      'The hinge is the first part to wear out.'
    ]
  },
  'phone-cases:case': {
    pros: [
      'A case is the cheapest insurance on a phone — far cheaper than a screen replacement.',
      'Raised lips around the camera and display stop scratches when face down.',
      'Grippy edges matter more than thickness for drop protection.'
    ],
    cons: [
      'Any case adds bulk, and the protective ones add noticeable bulk.',
      'Clear shells yellow with UV exposure unless explicitly treated.',
      'Wireless charging can slow through thick cases.'
    ]
  },
  'power-banks:wallcharger': {
    pros: [
      'Collapsing several chargers into one wall unit is the actual benefit.',
      'Retractable or built-in cables remove the tangled-bag problem.',
      'One plug covers a laptop, a phone and earbuds on a trip.'
    ],
    cons: [
      'A wall unit with built-in cables is a desk item; a failed cable cannot be swapped.',
      'Shared output means everything charges slower together.',
      'It is bulkier than a single-port brick in a pocket.'
    ]
  }
};

const FALLBACK = {
  pros: [
    'It does one job without requiring an account or an app.',
    'Build and finish are the parts worth judging from reviews rather than the spec sheet.',
    'It is small enough to keep where you need it.'
  ],
  cons: [
    'Long-term reliability is the unknown on any listing at this price.',
    'Support and spares are limited, so treat it as a consumable.',
    'Check the current reviews on Amazon before committing.'
  ]
};

module.exports = { CONTEXT, FALLBACK };
