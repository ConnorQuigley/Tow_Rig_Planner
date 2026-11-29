-- Cargo-area dimensions for every tow vehicle (schema v2). Built on top of seed.sql by tools/build-db.mjs.
-- bed_width_in: bed or cargo floor width, wall to wall. wheelwell_in: width between the wheel wells
-- (equal to the bed width on a flat floor such as a box or flatbed). body_width_in: body or cab width
-- without mirrors, used to draw the vehicle to scale. cab_back_in: front axle to the back of the cab,
-- for box trucks and chassis cabs. Published figures where the maker lists them for that generation;
-- class-typical values otherwise, flagged in truck_estimated_fields as 'bedw' and 'wellw'.

UPDATE trucks SET bed_width_in = 58.5, wheelwell_in = 44, body_width_in = 75.6 WHERE id = 'tac24sr5'; -- 2024+ Toyota Tacoma
UPDATE trucks SET bed_width_in = 58.5, wheelwell_in = 44, body_width_in = 75.6 WHERE id = 'tac24trd'; -- 2024+ Toyota Tacoma
UPDATE trucks SET bed_width_in = 56.7, wheelwell_in = 41.5, body_width_in = 75.2 WHERE id = 'tac16'; -- 2016–2023 Toyota Tacoma
UPDATE trucks SET bed_width_in = 57.8, wheelwell_in = 44.4, body_width_in = 74.7 WHERE id = 'col23lt'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET bed_width_in = 57.8, wheelwell_in = 44.4, body_width_in = 74.7 WHERE id = 'col23z71'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET bed_width_in = 57.8, wheelwell_in = 44.4, body_width_in = 74.7 WHERE id = 'col23zr2'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET bed_width_in = 57.8, wheelwell_in = 44.4, body_width_in = 74.3 WHERE id = 'col15'; -- 2015–2022 Chevrolet Colorado
UPDATE trucks SET bed_width_in = 61, wheelwell_in = 48, body_width_in = 75.5 WHERE id = 'rng24'; -- 2024+ Ford Ranger
UPDATE trucks SET bed_width_in = 61, wheelwell_in = 44.8, body_width_in = 73.3 WHERE id = 'rng19'; -- 2019–2023 Ford Ranger
UPDATE trucks SET bed_width_in = 58, wheelwell_in = 42.5, body_width_in = 73 WHERE id = 'fro22'; -- 2022+ Nissan Frontier
UPDATE trucks SET bed_width_in = 56.8, wheelwell_in = 44.8, body_width_in = 73.8 WHERE id = 'gla20'; -- 2020+ Jeep Gladiator
UPDATE trucks SET bed_width_in = 64, wheelwell_in = 50, body_width_in = 78.6 WHERE id = 'rid24'; -- 2024+ Honda Ridgeline
UPDATE trucks SET bed_width_in = 53.3, wheelwell_in = 42.6, body_width_in = 72.6 WHERE id = 'mav22'; -- 2022+ Ford Maverick
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25bh57'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25bh64'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25v6'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25lar'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25reb'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25lim'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25tq'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram25tc'; -- 2025+ Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 82.1 WHERE id = 'ram19'; -- 2019–2024 Ram 1500
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15xl'; -- 2021+ Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15lar'; -- 2021+ Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15pb'; -- 2021+ Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15max'; -- 2021+ Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15g13'; -- 2015–2020 Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'f15ltg'; -- 2022+ Ford F-150 Lightning
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.2 WHERE id = 'sil25ltz'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.2 WHERE id = 'sil25cus'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.2 WHERE id = 'sil25dmx'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50.6, body_width_in = 80 WHERE id = 'sil14'; -- 2014–2018 Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 66.7, wheelwell_in = 48.7, body_width_in = 80.2 WHERE id = 'tun22lim'; -- 2022+ Toyota Tundra
UPDATE trucks SET bed_width_in = 66.7, wheelwell_in = 48.7, body_width_in = 80.2 WHERE id = 'tun22plt'; -- 2022+ Toyota Tundra
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 50, body_width_in = 79.9 WHERE id = 'tun14'; -- 2014–2021 Toyota Tundra
UPDATE trucks SET bed_width_in = 61.3, wheelwell_in = 50.6, body_width_in = 79.5 WHERE id = 'tit20'; -- 2020–2024 Nissan Titan
UPDATE trucks SET bed_width_in = 54.1, wheelwell_in = 51.1, body_width_in = 81.8 WHERE id = 'r1t'; -- 2022+ Rivian R1T
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25hd64'; -- 2025+ Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25hd8'; -- 2025+ Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram21reg'; -- 2019–2024 Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram21mega'; -- 2019–2024 Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25hemi'; -- 2019+ Ram 2500
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f25xl2'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f25xl8'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f25plat'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f25psd'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 's25gas2'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 's25gas4'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 's25wt'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 's25dmx'; -- 2024+ Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25s64'; -- 2025+ Ram 3500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25s8'; -- 2025+ Ram 3500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram25d8'; -- 2025+ Ram 3500
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f35xl'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f35lar'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f35drw'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 's35drw'; -- 2024+ Chevrolet Silverado 3500HD
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah25lsr'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah25ls4'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'sub21'; -- 2021+ Chevrolet Suburban
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'exp25'; -- 2025+ Ford Expedition
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'seq23'; -- 2023+ Toyota Sequoia
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'wag25'; -- 2025+ Jeep Wagoneer
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'gc22'; -- 2022+ Jeep Grand Cherokee
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = '4r25'; -- 2025+ Toyota 4Runner
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'exl20'; -- 2020+ Ford Explorer
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'rav419'; -- 2019+ Toyota RAV4
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'rav4h'; -- 2019+ Toyota RAV4 Hybrid
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'rav406'; -- 2006–2012 Toyota RAV4
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'crv23'; -- 2023+ Honda CR-V
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'crv07'; -- 2007–2011 Honda CR-V
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'rog21'; -- 2021+ Nissan Rogue
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'esc20'; -- 2020+ Ford Escape
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'esc01'; -- 2001–2007 Ford Escape
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'bsp21'; -- 2021+ Ford Bronco Sport
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'equ25'; -- 2025+ Chevrolet Equinox
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'tuc22'; -- 2022+ Hyundai Tucson
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'spo23'; -- 2023+ Kia Sportage
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'for19'; -- 2019+ Subaru Forester
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'out20'; -- 2020+ Subaru Outback
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'cx5'; -- 2017–2025 Mazda CX-5
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'cx50'; -- 2023+ Mazda CX-50
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'com17'; -- 2017+ Jeep Compass
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'chkl'; -- 2014–2023 Jeep Cherokee (KL)
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'xj'; -- 1990–2001 Jeep Cherokee (XJ)
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'tig18'; -- 2018–2024 Volkswagen Tiguan
UPDATE trucks SET bed_width_in = 48, wheelwell_in = 40, body_width_in = 73 WHERE id = 'mody'; -- 2020+ Tesla Model Y
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'hig20'; -- 2020+ Toyota Highlander
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'hig08'; -- 2008–2019 Toyota Highlander
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'pil23'; -- 2023+ Honda Pilot
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'pil16'; -- 2016–2022 Honda Pilot
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'pas19'; -- 2019+ Honda Passport
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'tel20'; -- 2020+ Kia Telluride
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'pal20'; -- 2020+ Hyundai Palisade
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'sf24'; -- 2024+ Hyundai Santa Fe
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'sor21'; -- 2021+ Kia Sorento
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'asc19'; -- 2019+ Subaru Ascent
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'tra24'; -- 2024+ Chevrolet Traverse
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'pat22'; -- 2022+ Nissan Pathfinder
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'atl18'; -- 2018+ Volkswagen Atlas
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'cx90'; -- 2024+ Mazda CX-90
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'edg15'; -- 2015–2024 Ford Edge
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'gc11'; -- 2011–2021 Jeep Grand Cherokee (WK2)
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'gc05'; -- 2005–2010 Jeep Grand Cherokee (WK)
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'zj'; -- 1993–1998 Jeep Grand Cherokee (ZJ)
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'dur11'; -- 2011+ Dodge Durango
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'mdx22'; -- 2022+ Acura MDX
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'x5'; -- 2019+ BMW X5
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'q7'; -- 2017+ Audi Q7
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'gle'; -- 2020+ Mercedes-Benz GLE
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'xc90'; -- 2016+ Volvo XC90
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'def20'; -- 2020+ Land Rover Defender
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'rr22'; -- 2022+ Range Rover
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'rx23'; -- 2023+ Lexus RX
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'r1s'; -- 2022+ Rivian R1S
UPDATE trucks SET bed_width_in = 50, wheelwell_in = 42, body_width_in = 77.5 WHERE id = 'modx'; -- 2016+ Tesla Model X
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah15'; -- 2015–2020 Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah07'; -- 2007–2014 Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah00'; -- 2000–2006 Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'tah95'; -- 1995–1999 Chevrolet Tahoe
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'sub00'; -- 2000–2013 Chevrolet Suburban 2500
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'sub92'; -- 1992–1999 Chevrolet Suburban 2500
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'yuk21'; -- 2021+ GMC Yukon / Cadillac Escalade
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'exp18'; -- 2018–2024 Ford Expedition
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'exp03'; -- 2003–2017 Ford Expedition
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'exc00'; -- 2000–2005 Ford Excursion
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'exp91'; -- 1991–2001 Ford Explorer
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'exp02'; -- 2002–2010 Ford Explorer
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'nav18'; -- 2018+ Lincoln Navigator
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'arm17'; -- 2017–2024 Nissan Armada / Infiniti QX80
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'seq08'; -- 2008–2022 Toyota Sequoia
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'lc08'; -- 2008–2021 Toyota Land Cruiser (200)
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'lc24'; -- 2024+ Toyota Land Cruiser (250)
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'lx22'; -- 2022+ Lexus LX 600
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'gx24'; -- 2024+ Lexus GX 550
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = '4r10'; -- 2010–2024 Toyota 4Runner
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = '4r03'; -- 2003–2009 Toyota 4Runner
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = '4r96'; -- 1996–2002 Toyota 4Runner
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'bro21'; -- 2021+ Ford Bronco
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'wrl18'; -- 2018+ Jeep Wrangler (JL)
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'wrl07'; -- 2007–2018 Jeep Wrangler (JK)
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'xte05'; -- 2005–2015 Nissan Xterra
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'fjc'; -- 2007–2014 Toyota FJ Cruiser
UPDATE trucks SET bed_width_in = 46, wheelwell_in = 40, body_width_in = 75 WHERE id = 'blz95'; -- 1995–2005 Chevrolet Blazer (S-10)
UPDATE trucks SET bed_width_in = 52, wheelwell_in = 48, body_width_in = 80.5 WHERE id = 'dur04'; -- 2004–2009 Dodge Durango
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 50, body_width_in = 79 WHERE id = 'f15_92'; -- 1992–1996 Ford F-150
UPDATE trucks SET bed_width_in = 63.5, wheelwell_in = 50.3, body_width_in = 78.4 WHERE id = 'f15_97'; -- 1997–2003 Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50, body_width_in = 78.9 WHERE id = 'f15_04'; -- 2004–2008 Ford F-150
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50, body_width_in = 78.9 WHERE id = 'f15_09'; -- 2009–2014 Ford F-150
UPDATE trucks SET bed_width_in = 64, wheelwell_in = 50, body_width_in = 76.8 WHERE id = 'ck88'; -- 1988–1998 Chevrolet C/K 1500
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50, body_width_in = 78.5 WHERE id = 'sil99'; -- 1999–2006 Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50.6, body_width_in = 80 WHERE id = 'sil07'; -- 2007–2013 Chevrolet Silverado 1500
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.2 WHERE id = 'sie25'; -- 2019+ GMC Sierra 1500
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram94'; -- 1994–2001 Dodge Ram 1500
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram02'; -- 2002–2008 Dodge Ram 1500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram09'; -- 2009–2018 Ram 1500
UPDATE trucks SET bed_width_in = 60, wheelwell_in = 48, body_width_in = 75.2 WHERE id = 'tun00'; -- 2000–2006 Toyota Tundra
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 50, body_width_in = 79.9 WHERE id = 'tun07'; -- 2007–2013 Toyota Tundra
UPDATE trucks SET bed_width_in = 61.3, wheelwell_in = 50.6, body_width_in = 79.5 WHERE id = 'tit04'; -- 2004–2015 Nissan Titan
UPDATE trucks SET bed_width_in = 56, wheelwell_in = 41, body_width_in = 66.5 WHERE id = 'tac95'; -- 1995–2004 Toyota Tacoma
UPDATE trucks SET bed_width_in = 57.5, wheelwell_in = 41.5, body_width_in = 74.6 WHERE id = 'tac05'; -- 2005–2015 Toyota Tacoma
UPDATE trucks SET bed_width_in = 54.4, wheelwell_in = 40.4, body_width_in = 69.4 WHERE id = 'rng93'; -- 1993–2011 Ford Ranger
UPDATE trucks SET bed_width_in = 54, wheelwell_in = 40, body_width_in = 67.9 WHERE id = 's10'; -- 1994–2004 Chevrolet S-10
UPDATE trucks SET bed_width_in = 58, wheelwell_in = 45, body_width_in = 71.5 WHERE id = 'dak97'; -- 1997–2004 Dodge Dakota
UPDATE trucks SET bed_width_in = 57, wheelwell_in = 43, body_width_in = 67.6 WHERE id = 'col04'; -- 2004–2012 Chevrolet Colorado
UPDATE trucks SET bed_width_in = 58, wheelwell_in = 42.5, body_width_in = 73 WHERE id = 'fro05'; -- 2005–2021 Nissan Frontier
UPDATE trucks SET bed_width_in = 64, wheelwell_in = 50, body_width_in = 78.6 WHERE id = 'rid17'; -- 2017–2023 Honda Ridgeline
UPDATE trucks SET bed_width_in = 52.4, wheelwell_in = 42.8, body_width_in = 75 WHERE id = 'sc22'; -- 2022+ Hyundai Santa Cruz
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 50, body_width_in = 79 WHERE id = 'f25_90'; -- 1992–1997 Ford F-250
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f25_99'; -- 1999–2003 Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f25_03'; -- 2003–2007 Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f25_08'; -- 2008–2010 Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f25_11'; -- 2011–2016 Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f25_17'; -- 2017–2022 Ford F-250 Super Duty
UPDATE trucks SET bed_width_in = 64, wheelwell_in = 50, body_width_in = 79 WHERE id = 'ck25'; -- 1988–2000 Chevrolet C/K 2500
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50, body_width_in = 80 WHERE id = 'gm01hd'; -- 2001–2006 Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50, body_width_in = 80 WHERE id = 'gm07hd'; -- 2007–2010 Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50, body_width_in = 80 WHERE id = 'gm11hd'; -- 2011–2019 Chevrolet Silverado 2500HD
UPDATE trucks SET bed_width_in = 71.4, wheelwell_in = 50.6, body_width_in = 81.9 WHERE id = 'sie25hd'; -- 2020+ GMC Sierra 2500HD
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram94hd'; -- 1994–1998 Dodge Ram 2500
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram98hd'; -- 1998–2002 Dodge Ram 2500
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram03hd'; -- 2003–2009 Dodge Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram10hd'; -- 2010–2018 Ram 2500
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'rampw'; -- 2017+ Ram 2500 Power Wagon
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f35_99'; -- 1999–2007 Ford F-350 Super Duty DRW
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 79.9 WHERE id = 'f35_11'; -- 2011–2016 Ford F-350 Super Duty DRW
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f35_17'; -- 2017–2022 Ford F-350 Super Duty DRW
UPDATE trucks SET bed_width_in = 65, wheelwell_in = 51, body_width_in = 79.4 WHERE id = 'ram94_35'; -- 1994–2002 Dodge Ram 3500 DRW
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram10_35'; -- 2010–2018 Ram 3500 DRW
UPDATE trucks SET bed_width_in = 63, wheelwell_in = 50, body_width_in = 80 WHERE id = 'gm11_35'; -- 2011–2019 Chevrolet Silverado 3500HD DRW
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'f45_23'; -- 2023+ Ford F-450 Super Duty pickup
UPDATE trucks SET bed_width_in = 66.4, wheelwell_in = 51, body_width_in = 79.1 WHERE id = 'ram35ho'; -- 2023+ Ram 3500 High Output
UPDATE trucks SET bed_width_in = 70.2, wheelwell_in = 53, body_width_in = 81.3 WHERE id = 'tr150'; -- 2015+ Ford Transit 150
UPDATE trucks SET bed_width_in = 70.2, wheelwell_in = 53, body_width_in = 81.3 WHERE id = 'tr250'; -- 2015+ Ford Transit 250
UPDATE trucks SET bed_width_in = 70.2, wheelwell_in = 53, body_width_in = 81.3 WHERE id = 'tr350'; -- 2015+ Ford Transit 350
UPDATE trucks SET bed_width_in = 70.2, wheelwell_in = 53, body_width_in = 81.3 WHERE id = 'tr350hd'; -- 2015+ Ford Transit 350HD
UPDATE trucks SET bed_width_in = 70, wheelwell_in = 53.1, body_width_in = 79.7 WHERE id = 'spr25'; -- 2019+ Mercedes-Benz Sprinter 2500
UPDATE trucks SET bed_width_in = 70, wheelwell_in = 53.1, body_width_in = 79.7 WHERE id = 'spr35'; -- 2019+ Mercedes-Benz Sprinter 3500XD
UPDATE trucks SET bed_width_in = 70, wheelwell_in = 53.1, body_width_in = 79.7 WHERE id = 'spr07'; -- 2007–2018 Mercedes-Benz / Freightliner Sprinter 2500
UPDATE trucks SET bed_width_in = 74.8, wheelwell_in = 55.9, body_width_in = 82.7 WHERE id = 'pm25'; -- 2014+ Ram ProMaster 2500
UPDATE trucks SET bed_width_in = 74.8, wheelwell_in = 55.9, body_width_in = 82.7 WHERE id = 'pm35'; -- 2014+ Ram ProMaster 3500
UPDATE trucks SET bed_width_in = 63.6, wheelwell_in = 52.7, body_width_in = 79.3 WHERE id = 'xpr25'; -- 1996+ Chevrolet Express / GMC Savana 2500
UPDATE trucks SET bed_width_in = 63.6, wheelwell_in = 52.7, body_width_in = 79.3 WHERE id = 'xpr35'; -- 1996+ Chevrolet Express 3500
UPDATE trucks SET bed_width_in = 67, wheelwell_in = 52, body_width_in = 79.3 WHERE id = 'e350'; -- 1992–2014 Ford E-350 Econoline
UPDATE trucks SET bed_width_in = 70.2, wheelwell_in = 54.3, body_width_in = 79.9 WHERE id = 'nv25'; -- 2012–2021 Nissan NV2500 / NV3500
UPDATE trucks SET bed_width_in = 90, wheelwell_in = 90, body_width_in = 79.3, cab_back_in = 44 WHERE id = 'e450'; -- 2008+ Ford E-450 cutaway
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 80, cab_back_in = 85 WHERE id = 'f45c'; -- 2023+ Ford F-450 chassis cab
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 80, cab_back_in = 85 WHERE id = 'f55c'; -- 2023+ Ford F-550 chassis cab
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 80, cab_back_in = 85 WHERE id = 'f60c'; -- 2022+ Ford F-600 chassis cab
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 80, cab_back_in = 85 WHERE id = 'f45_99'; -- 1999–2016 Ford F-450 / F-550 chassis cab
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 91, cab_back_in = 60 WHERE id = 'f650'; -- 2016+ Ford F-650
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 79.1, cab_back_in = 84.5 WHERE id = 'r45c'; -- 2019+ Ram 4500 chassis cab
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 79.1, cab_back_in = 84.5 WHERE id = 'r55c'; -- 2019+ Ram 5500 chassis cab
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 81.9, cab_back_in = 87.5 WHERE id = 's45hd'; -- 2019+ Chevrolet Silverado 4500HD
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 81.9, cab_back_in = 87.5 WHERE id = 's55hd'; -- 2019+ Chevrolet Silverado 5500HD
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 80, cab_back_in = 87 WHERE id = 's65hd'; -- 2019+ Chevrolet Silverado 6500HD
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 79, cab_back_in = 85 WHERE id = 'kod'; -- 2003–2009 Chevrolet Kodiak / GMC TopKick C4500–C5500
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 79, cab_back_in = 24, cab_over = 1 WHERE id = 'npr'; -- 2016+ Isuzu NPR-HD
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 79, cab_back_in = 24, cab_over = 1 WHERE id = 'nqr'; -- 2016+ Isuzu NQR
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 79, cab_back_in = 24, cab_over = 1 WHERE id = 'nrr'; -- 2016+ Isuzu NRR
UPDATE trucks SET bed_width_in = 97, wheelwell_in = 97, body_width_in = 89, cab_back_in = 32, cab_over = 1 WHERE id = 'ftr'; -- 2018+ Isuzu FTR
UPDATE trucks SET bed_width_in = 97, wheelwell_in = 97, body_width_in = 90, cab_back_in = 66 WHERE id = 'hl6'; -- 2021+ Hino L6
UPDATE trucks SET bed_width_in = 97, wheelwell_in = 97, body_width_in = 92, cab_back_in = 70 WHERE id = 'm2'; -- 2002+ Freightliner M2 106
UPDATE trucks SET bed_width_in = 94, wheelwell_in = 94, body_width_in = 92, cab_back_in = 62 WHERE id = 'imv'; -- 2018+ International MV
UPDATE trucks SET bed_width_in = 65.2, wheelwell_in = 50.6, body_width_in = 79.9 WHERE id = 'uhpk'; -- U-Haul rental pickup
UPDATE trucks SET bed_width_in = 76, wheelwell_in = 76, body_width_in = 79.3, cab_back_in = 44 WHERE id = 'uh10'; -- U-Haul rental 10 ft truck
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 79.3, cab_back_in = 44 WHERE id = 'uh15'; -- U-Haul rental 15 ft truck
UPDATE trucks SET bed_width_in = 92, wheelwell_in = 92, body_width_in = 79.3, cab_back_in = 44 WHERE id = 'uh20'; -- U-Haul rental 20 ft truck
UPDATE trucks SET bed_width_in = 99, wheelwell_in = 99, body_width_in = 91, cab_back_in = 60 WHERE id = 'uh26'; -- U-Haul rental 26 ft truck
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'ent34'; -- Enterprise rental 3/4-ton pickup
UPDATE trucks SET bed_width_in = 69.3, wheelwell_in = 50.9, body_width_in = 80 WHERE id = 'ent1t'; -- Enterprise rental 1-ton pickup

-- Box trucks: wheelbase and overhang adjusted so the listed box fits behind the cab.
UPDATE trucks SET wheelbase_in = 150, rear_overhang_in = 83 WHERE id = 'npr'; -- was 150 / 80
UPDATE trucks SET wheelbase_in = 176, rear_overhang_in = 105 WHERE id = 'nrr'; -- was 176 / 96
UPDATE trucks SET wheelbase_in = 218, rear_overhang_in = 119 WHERE id = 'ftr'; -- was 218 / 110
UPDATE trucks SET wheelbase_in = 254, rear_overhang_in = 117 WHERE id = 'hl6'; -- was 218 / 110
UPDATE trucks SET wheelbase_in = 266, rear_overhang_in = 133 WHERE id = 'm2'; -- was 236 / 120

INSERT INTO truck_estimated_fields (truck_id, field) VALUES
 ('tac24sr5', 'bedw'), ('tac24sr5', 'wellw'),
 ('tac24trd', 'bedw'), ('tac24trd', 'wellw'),
 ('col23lt', 'bedw'), ('col23lt', 'wellw'),
 ('col23z71', 'bedw'), ('col23z71', 'wellw'),
 ('col23zr2', 'bedw'), ('col23zr2', 'wellw'),
 ('rng24', 'bedw'), ('rng24', 'wellw'),
 ('fro22', 'bedw'), ('fro22', 'wellw'),
 ('sil14', 'bedw'), ('sil14', 'wellw'),
 ('tun22lim', 'bedw'), ('tun22lim', 'wellw'),
 ('tun22plt', 'bedw'), ('tun22plt', 'wellw'),
 ('tun14', 'bedw'), ('tun14', 'wellw'),
 ('tit20', 'bedw'), ('tit20', 'wellw'),
 ('tah25lsr', 'bedw'), ('tah25lsr', 'wellw'),
 ('tah25ls4', 'bedw'), ('tah25ls4', 'wellw'),
 ('sub21', 'bedw'), ('sub21', 'wellw'),
 ('exp25', 'bedw'), ('exp25', 'wellw'),
 ('seq23', 'bedw'), ('seq23', 'wellw'),
 ('wag25', 'bedw'), ('wag25', 'wellw'),
 ('gc22', 'bedw'), ('gc22', 'wellw'),
 ('4r25', 'bedw'), ('4r25', 'wellw'),
 ('exl20', 'bedw'), ('exl20', 'wellw'),
 ('rav419', 'bedw'), ('rav419', 'wellw'),
 ('rav4h', 'bedw'), ('rav4h', 'wellw'),
 ('rav406', 'bedw'), ('rav406', 'wellw'),
 ('crv23', 'bedw'), ('crv23', 'wellw'),
 ('crv07', 'bedw'), ('crv07', 'wellw'),
 ('rog21', 'bedw'), ('rog21', 'wellw'),
 ('esc20', 'bedw'), ('esc20', 'wellw'),
 ('esc01', 'bedw'), ('esc01', 'wellw'),
 ('bsp21', 'bedw'), ('bsp21', 'wellw'),
 ('equ25', 'bedw'), ('equ25', 'wellw'),
 ('tuc22', 'bedw'), ('tuc22', 'wellw'),
 ('spo23', 'bedw'), ('spo23', 'wellw'),
 ('for19', 'bedw'), ('for19', 'wellw'),
 ('out20', 'bedw'), ('out20', 'wellw'),
 ('cx5', 'bedw'), ('cx5', 'wellw'),
 ('cx50', 'bedw'), ('cx50', 'wellw'),
 ('com17', 'bedw'), ('com17', 'wellw'),
 ('chkl', 'bedw'), ('chkl', 'wellw'),
 ('xj', 'bedw'), ('xj', 'wellw'),
 ('tig18', 'bedw'), ('tig18', 'wellw'),
 ('mody', 'bedw'), ('mody', 'wellw'),
 ('hig20', 'bedw'), ('hig20', 'wellw'),
 ('hig08', 'bedw'), ('hig08', 'wellw'),
 ('pil23', 'bedw'), ('pil23', 'wellw'),
 ('pil16', 'bedw'), ('pil16', 'wellw'),
 ('pas19', 'bedw'), ('pas19', 'wellw'),
 ('tel20', 'bedw'), ('tel20', 'wellw'),
 ('pal20', 'bedw'), ('pal20', 'wellw'),
 ('sf24', 'bedw'), ('sf24', 'wellw'),
 ('sor21', 'bedw'), ('sor21', 'wellw'),
 ('asc19', 'bedw'), ('asc19', 'wellw'),
 ('tra24', 'bedw'), ('tra24', 'wellw'),
 ('pat22', 'bedw'), ('pat22', 'wellw'),
 ('atl18', 'bedw'), ('atl18', 'wellw'),
 ('cx90', 'bedw'), ('cx90', 'wellw'),
 ('edg15', 'bedw'), ('edg15', 'wellw'),
 ('gc11', 'bedw'), ('gc11', 'wellw'),
 ('gc05', 'bedw'), ('gc05', 'wellw'),
 ('zj', 'bedw'), ('zj', 'wellw'),
 ('dur11', 'bedw'), ('dur11', 'wellw'),
 ('mdx22', 'bedw'), ('mdx22', 'wellw'),
 ('x5', 'bedw'), ('x5', 'wellw'),
 ('q7', 'bedw'), ('q7', 'wellw'),
 ('gle', 'bedw'), ('gle', 'wellw'),
 ('xc90', 'bedw'), ('xc90', 'wellw'),
 ('def20', 'bedw'), ('def20', 'wellw'),
 ('rr22', 'bedw'), ('rr22', 'wellw'),
 ('rx23', 'bedw'), ('rx23', 'wellw'),
 ('r1s', 'bedw'), ('r1s', 'wellw'),
 ('modx', 'bedw'), ('modx', 'wellw'),
 ('tah15', 'bedw'), ('tah15', 'wellw'),
 ('tah07', 'bedw'), ('tah07', 'wellw'),
 ('tah00', 'bedw'), ('tah00', 'wellw'),
 ('tah95', 'bedw'), ('tah95', 'wellw'),
 ('sub00', 'bedw'), ('sub00', 'wellw'),
 ('sub92', 'bedw'), ('sub92', 'wellw'),
 ('yuk21', 'bedw'), ('yuk21', 'wellw'),
 ('exp18', 'bedw'), ('exp18', 'wellw'),
 ('exp03', 'bedw'), ('exp03', 'wellw'),
 ('exc00', 'bedw'), ('exc00', 'wellw'),
 ('exp91', 'bedw'), ('exp91', 'wellw'),
 ('exp02', 'bedw'), ('exp02', 'wellw'),
 ('nav18', 'bedw'), ('nav18', 'wellw'),
 ('arm17', 'bedw'), ('arm17', 'wellw'),
 ('seq08', 'bedw'), ('seq08', 'wellw'),
 ('lc08', 'bedw'), ('lc08', 'wellw'),
 ('lc24', 'bedw'), ('lc24', 'wellw'),
 ('lx22', 'bedw'), ('lx22', 'wellw'),
 ('gx24', 'bedw'), ('gx24', 'wellw'),
 ('4r10', 'bedw'), ('4r10', 'wellw'),
 ('4r03', 'bedw'), ('4r03', 'wellw'),
 ('4r96', 'bedw'), ('4r96', 'wellw'),
 ('bro21', 'bedw'), ('bro21', 'wellw'),
 ('wrl18', 'bedw'), ('wrl18', 'wellw'),
 ('wrl07', 'bedw'), ('wrl07', 'wellw'),
 ('xte05', 'bedw'), ('xte05', 'wellw'),
 ('fjc', 'bedw'), ('fjc', 'wellw'),
 ('blz95', 'bedw'), ('blz95', 'wellw'),
 ('dur04', 'bedw'), ('dur04', 'wellw'),
 ('f15_92', 'bedw'), ('f15_92', 'wellw'),
 ('f15_97', 'bedw'), ('f15_97', 'wellw'),
 ('f15_04', 'bedw'), ('f15_04', 'wellw'),
 ('f15_09', 'bedw'), ('f15_09', 'wellw'),
 ('ck88', 'bedw'), ('ck88', 'wellw'),
 ('sil99', 'bedw'), ('sil99', 'wellw'),
 ('sil07', 'bedw'), ('sil07', 'wellw'),
 ('ram94', 'bedw'), ('ram94', 'wellw'),
 ('ram02', 'bedw'), ('ram02', 'wellw'),
 ('ram09', 'bedw'), ('ram09', 'wellw'),
 ('tun00', 'bedw'), ('tun00', 'wellw'),
 ('tun07', 'bedw'), ('tun07', 'wellw'),
 ('tit04', 'bedw'), ('tit04', 'wellw'),
 ('tac95', 'bedw'), ('tac95', 'wellw'),
 ('tac05', 'bedw'), ('tac05', 'wellw'),
 ('rng93', 'bedw'), ('rng93', 'wellw'),
 ('s10', 'bedw'), ('s10', 'wellw'),
 ('dak97', 'bedw'), ('dak97', 'wellw'),
 ('col04', 'bedw'), ('col04', 'wellw'),
 ('fro05', 'bedw'), ('fro05', 'wellw'),
 ('sc22', 'bedw'), ('sc22', 'wellw'),
 ('f25_90', 'bedw'), ('f25_90', 'wellw'),
 ('f25_99', 'bedw'), ('f25_99', 'wellw'),
 ('f25_03', 'bedw'), ('f25_03', 'wellw'),
 ('f25_08', 'bedw'), ('f25_08', 'wellw'),
 ('f25_11', 'bedw'), ('f25_11', 'wellw'),
 ('ck25', 'bedw'), ('ck25', 'wellw'),
 ('gm01hd', 'bedw'), ('gm01hd', 'wellw'),
 ('gm07hd', 'bedw'), ('gm07hd', 'wellw'),
 ('gm11hd', 'bedw'), ('gm11hd', 'wellw'),
 ('ram94hd', 'bedw'), ('ram94hd', 'wellw'),
 ('ram98hd', 'bedw'), ('ram98hd', 'wellw'),
 ('ram03hd', 'bedw'), ('ram03hd', 'wellw'),
 ('ram10hd', 'bedw'), ('ram10hd', 'wellw'),
 ('rampw', 'bedw'), ('rampw', 'wellw'),
 ('f35_99', 'bedw'), ('f35_99', 'wellw'),
 ('f35_11', 'bedw'), ('f35_11', 'wellw'),
 ('ram94_35', 'bedw'), ('ram94_35', 'wellw'),
 ('ram10_35', 'bedw'), ('ram10_35', 'wellw'),
 ('gm11_35', 'bedw'), ('gm11_35', 'wellw'),
 ('xpr25', 'bedw'), ('xpr25', 'wellw'),
 ('xpr35', 'bedw'), ('xpr35', 'wellw'),
 ('e350', 'bedw'), ('e350', 'wellw'),
 ('nv25', 'bedw'), ('nv25', 'wellw'),
 ('e450', 'bedw'), ('e450', 'wellw'),
 ('f45c', 'bedw'), ('f45c', 'wellw'),
 ('f55c', 'bedw'), ('f55c', 'wellw'),
 ('f60c', 'bedw'), ('f60c', 'wellw'),
 ('f45_99', 'bedw'), ('f45_99', 'wellw'),
 ('f650', 'bedw'), ('f650', 'wellw'),
 ('r45c', 'bedw'), ('r45c', 'wellw'),
 ('r55c', 'bedw'), ('r55c', 'wellw'),
 ('s45hd', 'bedw'), ('s45hd', 'wellw'),
 ('s55hd', 'bedw'), ('s55hd', 'wellw'),
 ('s65hd', 'bedw'), ('s65hd', 'wellw'),
 ('kod', 'bedw'), ('kod', 'wellw'),
 ('npr', 'bedw'), ('npr', 'wellw'),
 ('nqr', 'bedw'), ('nqr', 'wellw'),
 ('nrr', 'bedw'), ('nrr', 'wellw'),
 ('ftr', 'bedw'), ('ftr', 'wellw'),
 ('hl6', 'bedw'), ('hl6', 'wellw'),
 ('m2', 'bedw'), ('m2', 'wellw'),
 ('imv', 'bedw'), ('imv', 'wellw'),
 ('uhpk', 'bedw'), ('uhpk', 'wellw'),
 ('uh10', 'bedw'), ('uh10', 'wellw'),
 ('uh15', 'bedw'), ('uh15', 'wellw'),
 ('uh20', 'bedw'), ('uh20', 'wellw'),
 ('uh26', 'bedw'), ('uh26', 'wellw'),
 ('ent34', 'bedw'), ('ent34', 'wellw'),
 ('ent1t', 'bedw'), ('ent1t', 'wellw');

-- Pre-trip checklist items that only apply when towing (hidden in "No trailer" mode).
UPDATE checklist_items SET needs_trailer = 1 WHERE section_id IN (SELECT id FROM checklist_sections WHERE checklist = 'gear' AND title IN ('Hitch and coupler','Chains and breakaway','Lights and wiring','Brakes'));
UPDATE checklist_items SET needs_trailer = 1 WHERE text IN ('Trailer tires at sidewall pressure (cold)','Spare and jack on board for the trailer','About 60% of cargo ahead of the trailer axle');
