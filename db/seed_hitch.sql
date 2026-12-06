-- Hitch heights (schema v5), inches. Built on top of seed.sql by tools/build-db.mjs (library trailers get theirs from
-- tools/import-trailers.mjs). trucks.ball_h_in: unloaded truck on level ground, top of a standard 2-5/16 in ball on a
-- flat (0 rise / 0 drop) ball mount, about 3 in above the top of the receiver opening. It varies with tires, lift and
-- leveling kits, so every value is an estimate from the truck's load-floor height and body style (e.g. pickups put the
-- receiver top about 14-15 in below the bed floor; a Ram 1500 measures about 21 in to the receiver top) and is marked
-- for the owner to measure. trucks.hitch_sag_in: inches the hitch drops per 1,000 lb of tongue weight without weight
-- distribution, typical for the class. trailers.coupler_h_in: trailer level, ground to the top of the ball (bumper
-- pull and gooseneck couplers; bumper pulls are typically 16-20 in) or the bottom of the pin plate (fifth wheels, typically about 52 in; the overhang sits about 16 in higher).

UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 2.2 WHERE id = 'tac24sr5'; -- 2024+ Toyota Tacoma
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 2.2 WHERE id = 'tac24trd'; -- 2024+ Toyota Tacoma
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.2 WHERE id = 'tac16'; -- 2016–2023 Toyota Tacoma
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 2.2 WHERE id = 'col23lt'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 2.2 WHERE id = 'col23z71'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 2.2 WHERE id = 'col23zr2'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.2 WHERE id = 'col15'; -- 2015–2022 Chevrolet Colorado
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 2.2 WHERE id = 'rng24'; -- 2024+ Ford Ranger
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 2.2 WHERE id = 'rng19'; -- 2019–2023 Ford Ranger
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 2.2 WHERE id = 'fro22'; -- 2022+ Nissan Frontier
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 2.2 WHERE id = 'gla20'; -- 2020+ Jeep Gladiator
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 2.2 WHERE id = 'rid24'; -- 2024+ Honda Ridgeline
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 2.2 WHERE id = 'mav22'; -- 2022+ Ford Maverick
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram25bh57'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram25bh64'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram25v6'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram25lar'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.7 WHERE id = 'ram25reb'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram25lim'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.7 WHERE id = 'ram25tq'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.7 WHERE id = 'ram25tc'; -- 2025+ Ram 1500
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'ram19'; -- 2019–2024 Ram 1500
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.7 WHERE id = 'f15xl'; -- 2021+ Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15lar'; -- 2021+ Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15pb'; -- 2021+ Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15max'; -- 2021+ Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15g13'; -- 2015–2020 Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15ltg'; -- 2022+ Ford F-150 Lightning
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'sil25ltz'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'sil25cus'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'sil25dmx'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 1.7 WHERE id = 'sil14'; -- 2014–2018 Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 1.7 WHERE id = 'tun22lim'; -- 2022+ Toyota Tundra
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 1.7 WHERE id = 'tun22plt'; -- 2022+ Toyota Tundra
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'tun14'; -- 2014–2021 Toyota Tundra
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 1.7 WHERE id = 'tit20'; -- 2020–2024 Nissan Titan
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.7 WHERE id = 'r1t'; -- 2022+ Rivian R1T
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'ram25hd64'; -- 2025+ Ram 2500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'ram25hd8'; -- 2025+ Ram 2500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'ram21reg'; -- 2019–2024 Ram 2500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'ram21mega'; -- 2019–2024 Ram 2500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'ram25hemi'; -- 2019+ Ram 2500
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 1.0 WHERE id = 'f25xl2'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 1.0 WHERE id = 'f25xl8'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 1.0 WHERE id = 'f25plat'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 1.0 WHERE id = 'f25psd'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.0 WHERE id = 's25gas2'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 26.0, hitch_sag_in = 1.0 WHERE id = 's25gas4'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.0 WHERE id = 's25wt'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 26.0, hitch_sag_in = 1.0 WHERE id = 's25dmx'; -- 2024+ Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'ram25s64'; -- 2025+ Ram 3500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'ram25s8'; -- 2025+ Ram 3500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'ram25d8'; -- 2025+ Ram 3500
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'f35xl'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'f35lar'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'f35drw'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET ball_h_in = 26.0, hitch_sag_in = 0.8 WHERE id = 's35drw'; -- 2024+ Chevrolet Silverado 3500HD
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'tah25lsr'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'tah25ls4'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'sub21'; -- 2021+ Chevrolet Suburban
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'exp25'; -- 2025+ Ford Expedition
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.9 WHERE id = 'seq23'; -- 2023+ Toyota Sequoia
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'wag25'; -- 2025+ Jeep Wagoneer
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'gc22'; -- 2022+ Jeep Grand Cherokee
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = '4r25'; -- 2025+ Toyota 4Runner
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'exl20'; -- 2020+ Ford Explorer
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'rav419'; -- 2019+ Toyota RAV4
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'rav4h'; -- 2019+ Toyota RAV4 Hybrid
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'rav406'; -- 2006–2012 Toyota RAV4
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'crv23'; -- 2023+ Honda CR-V
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'crv07'; -- 2007–2011 Honda CR-V
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'rog21'; -- 2021+ Nissan Rogue
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'esc20'; -- 2020+ Ford Escape
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'esc01'; -- 2001–2007 Ford Escape
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 3.0 WHERE id = 'bsp21'; -- 2021+ Ford Bronco Sport
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'equ25'; -- 2025+ Chevrolet Equinox
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'tuc22'; -- 2022+ Hyundai Tucson
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'spo23'; -- 2023+ Kia Sportage
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'for19'; -- 2019+ Subaru Forester
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'out20'; -- 2020+ Subaru Outback
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'cx5'; -- 2017–2025 Mazda CX-5
UPDATE trucks SET ball_h_in = 18.0, hitch_sag_in = 3.0 WHERE id = 'cx50'; -- 2023+ Mazda CX-50
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 3.0 WHERE id = 'com17'; -- 2017+ Jeep Compass
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 3.0 WHERE id = 'chkl'; -- 2014–2023 Jeep Cherokee (KL)
UPDATE trucks SET ball_h_in = 18.0, hitch_sag_in = 3.0 WHERE id = 'xj'; -- 1990–2001 Jeep Cherokee (XJ)
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'tig18'; -- 2018–2024 Volkswagen Tiguan
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 3.0 WHERE id = 'mody'; -- 2020+ Tesla Model Y
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'hig20'; -- 2020+ Toyota Highlander
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'hig08'; -- 2008–2019 Toyota Highlander
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'pil23'; -- 2023+ Honda Pilot
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'pil16'; -- 2016–2022 Honda Pilot
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'pas19'; -- 2019+ Honda Passport
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'tel20'; -- 2020+ Kia Telluride
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'pal20'; -- 2020+ Hyundai Palisade
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'sf24'; -- 2024+ Hyundai Santa Fe
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.4 WHERE id = 'sor21'; -- 2021+ Kia Sorento
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'asc19'; -- 2019+ Subaru Ascent
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'tra24'; -- 2024+ Chevrolet Traverse
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'pat22'; -- 2022+ Nissan Pathfinder
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'atl18'; -- 2018+ Volkswagen Atlas
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'cx90'; -- 2024+ Mazda CX-90
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.4 WHERE id = 'edg15'; -- 2015–2024 Ford Edge
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'gc11'; -- 2011–2021 Jeep Grand Cherokee (WK2)
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'gc05'; -- 2005–2010 Jeep Grand Cherokee (WK)
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 2.4 WHERE id = 'zj'; -- 1993–1998 Jeep Grand Cherokee (ZJ)
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.4 WHERE id = 'dur11'; -- 2011+ Dodge Durango
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.4 WHERE id = 'mdx22'; -- 2022+ Acura MDX
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'x5'; -- 2019+ BMW X5
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.4 WHERE id = 'q7'; -- 2017+ Audi Q7
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'gle'; -- 2020+ Mercedes-Benz GLE
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 2.4 WHERE id = 'xc90'; -- 2016+ Volvo XC90
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 2.4 WHERE id = 'def20'; -- 2020+ Land Rover Defender
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 2.4 WHERE id = 'rr22'; -- 2022+ Range Rover
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.4 WHERE id = 'rx23'; -- 2023+ Lexus RX
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 2.4 WHERE id = 'r1s'; -- 2022+ Rivian R1S
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 2.4 WHERE id = 'modx'; -- 2016+ Tesla Model X
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'tah15'; -- 2015–2020 Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.9 WHERE id = 'tah07'; -- 2007–2014 Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.9 WHERE id = 'tah00'; -- 2000–2006 Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'tah95'; -- 1995–1999 Chevrolet Tahoe
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.9 WHERE id = 'sub00'; -- 2000–2013 Chevrolet Suburban 2500
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'sub92'; -- 1992–1999 Chevrolet Suburban 2500
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'yuk21'; -- 2021+ GMC Yukon / Cadillac Escalade
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'exp18'; -- 2018–2024 Ford Expedition
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'exp03'; -- 2003–2017 Ford Expedition
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 1.9 WHERE id = 'exc00'; -- 2000–2005 Ford Excursion
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 1.9 WHERE id = 'exp91'; -- 1991–2001 Ford Explorer
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 1.9 WHERE id = 'exp02'; -- 2002–2010 Ford Explorer
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'nav18'; -- 2018+ Lincoln Navigator
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = 'arm17'; -- 2017–2024 Nissan Armada / Infiniti QX80
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'seq08'; -- 2008–2022 Toyota Sequoia
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'lc08'; -- 2008–2021 Toyota Land Cruiser (200)
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'lc24'; -- 2024+ Toyota Land Cruiser (250)
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'lx22'; -- 2022+ Lexus LX 600
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.9 WHERE id = 'gx24'; -- 2024+ Lexus GX 550
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.9 WHERE id = '4r10'; -- 2010–2024 Toyota 4Runner
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.9 WHERE id = '4r03'; -- 2003–2009 Toyota 4Runner
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 1.9 WHERE id = '4r96'; -- 1996–2002 Toyota 4Runner
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.9 WHERE id = 'bro21'; -- 2021+ Ford Bronco
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.9 WHERE id = 'wrl18'; -- 2018+ Jeep Wrangler (JL)
UPDATE trucks SET ball_h_in = 20.0, hitch_sag_in = 1.9 WHERE id = 'wrl07'; -- 2007–2018 Jeep Wrangler (JK)
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.9 WHERE id = 'xte05'; -- 2005–2015 Nissan Xterra
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 1.9 WHERE id = 'fjc'; -- 2007–2014 Toyota FJ Cruiser
UPDATE trucks SET ball_h_in = 18.0, hitch_sag_in = 1.9 WHERE id = 'blz95'; -- 1995–2005 Chevrolet Blazer (S-10)
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.9 WHERE id = 'dur04'; -- 2004–2009 Dodge Durango
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.7 WHERE id = 'f15_92'; -- 1992–1996 Ford F-150
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.7 WHERE id = 'f15_97'; -- 1997–2003 Ford F-150
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'f15_04'; -- 2004–2008 Ford F-150
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'f15_09'; -- 2009–2014 Ford F-150
UPDATE trucks SET ball_h_in = 21.0, hitch_sag_in = 1.7 WHERE id = 'ck88'; -- 1988–1998 Chevrolet C/K 1500
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.7 WHERE id = 'sil99'; -- 1999–2006 Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 1.7 WHERE id = 'sil07'; -- 2007–2013 Chevrolet Silverado 1500
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.7 WHERE id = 'sie25'; -- 2019+ GMC Sierra 1500
UPDATE trucks SET ball_h_in = 21.5, hitch_sag_in = 1.7 WHERE id = 'ram94'; -- 1994–2001 Dodge Ram 1500
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 1.7 WHERE id = 'ram02'; -- 2002–2008 Dodge Ram 1500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'ram09'; -- 2009–2018 Ram 1500
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 1.7 WHERE id = 'tun00'; -- 2000–2006 Toyota Tundra
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'tun07'; -- 2007–2013 Toyota Tundra
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.7 WHERE id = 'tit04'; -- 2004–2015 Nissan Titan
UPDATE trucks SET ball_h_in = 17.5, hitch_sag_in = 2.2 WHERE id = 'tac95'; -- 1995–2004 Toyota Tacoma
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.2 WHERE id = 'tac05'; -- 2005–2015 Toyota Tacoma
UPDATE trucks SET ball_h_in = 17.5, hitch_sag_in = 2.2 WHERE id = 'rng93'; -- 1993–2011 Ford Ranger
UPDATE trucks SET ball_h_in = 16.5, hitch_sag_in = 2.2 WHERE id = 's10'; -- 1994–2004 Chevrolet S-10
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.2 WHERE id = 'dak97'; -- 1997–2004 Dodge Dakota
UPDATE trucks SET ball_h_in = 19.5, hitch_sag_in = 2.2 WHERE id = 'col04'; -- 2004–2012 Chevrolet Colorado
UPDATE trucks SET ball_h_in = 20.5, hitch_sag_in = 2.2 WHERE id = 'fro05'; -- 2005–2021 Nissan Frontier
UPDATE trucks SET ball_h_in = 19.0, hitch_sag_in = 2.2 WHERE id = 'rid17'; -- 2017–2023 Honda Ridgeline
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 2.2 WHERE id = 'sc22'; -- 2022+ Hyundai Santa Cruz
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.0 WHERE id = 'f25_90'; -- 1992–1997 Ford F-250
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'f25_99'; -- 1999–2003 Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'f25_03'; -- 2003–2007 Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'f25_08'; -- 2008–2010 Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'f25_11'; -- 2011–2016 Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 1.0 WHERE id = 'f25_17'; -- 2017–2022 Ford F-250 Super Duty
UPDATE trucks SET ball_h_in = 23.5, hitch_sag_in = 1.0 WHERE id = 'ck25'; -- 1988–2000 Chevrolet C/K 2500
UPDATE trucks SET ball_h_in = 25.0, hitch_sag_in = 1.0 WHERE id = 'gm01hd'; -- 2001–2006 Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 25.0, hitch_sag_in = 1.0 WHERE id = 'gm07hd'; -- 2007–2010 Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 25.5, hitch_sag_in = 1.0 WHERE id = 'gm11hd'; -- 2011–2019 Chevrolet Silverado 2500HD
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'sie25hd'; -- 2020+ GMC Sierra 2500HD
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.0 WHERE id = 'ram94hd'; -- 1994–1998 Dodge Ram 2500
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 1.0 WHERE id = 'ram98hd'; -- 1998–2002 Dodge Ram 2500
UPDATE trucks SET ball_h_in = 25.5, hitch_sag_in = 1.0 WHERE id = 'ram03hd'; -- 2003–2009 Dodge Ram 2500
UPDATE trucks SET ball_h_in = 26.0, hitch_sag_in = 1.0 WHERE id = 'ram10hd'; -- 2010–2018 Ram 2500
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 1.0 WHERE id = 'rampw'; -- 2017+ Ram 2500 Power Wagon
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'f35_99'; -- 1999–2007 Ford F-350 Super Duty DRW
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'f35_11'; -- 2011–2016 Ford F-350 Super Duty DRW
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'f35_17'; -- 2017–2022 Ford F-350 Super Duty DRW
UPDATE trucks SET ball_h_in = 24.5, hitch_sag_in = 0.8 WHERE id = 'ram94_35'; -- 1994–2002 Dodge Ram 3500 DRW
UPDATE trucks SET ball_h_in = 26.0, hitch_sag_in = 0.8 WHERE id = 'ram10_35'; -- 2010–2018 Ram 3500 DRW
UPDATE trucks SET ball_h_in = 25.5, hitch_sag_in = 0.8 WHERE id = 'gm11_35'; -- 2011–2019 Chevrolet Silverado 3500HD DRW
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'f45_23'; -- 2023+ Ford F-450 Super Duty pickup
UPDATE trucks SET ball_h_in = 26.5, hitch_sag_in = 0.8 WHERE id = 'ram35ho'; -- 2023+ Ram 3500 High Output
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'tr150'; -- 2015+ Ford Transit 150
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'tr250'; -- 2015+ Ford Transit 250
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'tr350'; -- 2015+ Ford Transit 350
UPDATE trucks SET ball_h_in = 22.1, hitch_sag_in = 1.2 WHERE id = 'tr350hd'; -- 2015+ Ford Transit 350HD
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'spr25'; -- 2019+ Mercedes-Benz Sprinter 2500
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 1.2 WHERE id = 'spr35'; -- 2019+ Mercedes-Benz Sprinter 3500XD
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'spr07'; -- 2007–2018 Mercedes-Benz / Freightliner Sprinter 2500
UPDATE trucks SET ball_h_in = 18.5, hitch_sag_in = 1.2 WHERE id = 'pm25'; -- 2014+ Ram ProMaster 2500
UPDATE trucks SET ball_h_in = 18.7, hitch_sag_in = 1.2 WHERE id = 'pm35'; -- 2014+ Ram ProMaster 3500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.2 WHERE id = 'xpr25'; -- 1996+ Chevrolet Express / GMC Savana 2500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.2 WHERE id = 'xpr35'; -- 1996+ Chevrolet Express 3500
UPDATE trucks SET ball_h_in = 22.5, hitch_sag_in = 1.2 WHERE id = 'e350'; -- 1992–2014 Ford E-350 Econoline
UPDATE trucks SET ball_h_in = 21.6, hitch_sag_in = 1.2 WHERE id = 'nv25'; -- 2012–2021 Nissan NV2500 / NV3500
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 0.6 WHERE id = 'e450'; -- 2008+ Ford E-450 cutaway
UPDATE trucks SET ball_h_in = 28.0, hitch_sag_in = 0.6 WHERE id = 'f45c'; -- 2023+ Ford F-450 chassis cab
UPDATE trucks SET ball_h_in = 28.0, hitch_sag_in = 0.6 WHERE id = 'f55c'; -- 2023+ Ford F-550 chassis cab
UPDATE trucks SET ball_h_in = 29.0, hitch_sag_in = 0.6 WHERE id = 'f60c'; -- 2022+ Ford F-600 chassis cab
UPDATE trucks SET ball_h_in = 28.0, hitch_sag_in = 0.6 WHERE id = 'f45_99'; -- 1999–2016 Ford F-450 / F-550 chassis cab
UPDATE trucks SET ball_h_in = 35.0, hitch_sag_in = 0.6 WHERE id = 'f650'; -- 2016+ Ford F-650
UPDATE trucks SET ball_h_in = 28.0, hitch_sag_in = 0.6 WHERE id = 'r45c'; -- 2019+ Ram 4500 chassis cab
UPDATE trucks SET ball_h_in = 28.0, hitch_sag_in = 0.6 WHERE id = 'r55c'; -- 2019+ Ram 5500 chassis cab
UPDATE trucks SET ball_h_in = 30.0, hitch_sag_in = 0.6 WHERE id = 's45hd'; -- 2019+ Chevrolet Silverado 4500HD
UPDATE trucks SET ball_h_in = 30.0, hitch_sag_in = 0.6 WHERE id = 's55hd'; -- 2019+ Chevrolet Silverado 5500HD
UPDATE trucks SET ball_h_in = 31.0, hitch_sag_in = 0.6 WHERE id = 's65hd'; -- 2019+ Chevrolet Silverado 6500HD
UPDATE trucks SET ball_h_in = 32.0, hitch_sag_in = 0.6 WHERE id = 'kod'; -- 2003–2009 Chevrolet Kodiak / GMC TopKick C4500–C5500
UPDATE trucks SET ball_h_in = 29.0, hitch_sag_in = 0.6 WHERE id = 'npr'; -- 2016+ Isuzu NPR-HD
UPDATE trucks SET ball_h_in = 30.0, hitch_sag_in = 0.6 WHERE id = 'nqr'; -- 2016+ Isuzu NQR
UPDATE trucks SET ball_h_in = 31.0, hitch_sag_in = 0.6 WHERE id = 'nrr'; -- 2016+ Isuzu NRR
UPDATE trucks SET ball_h_in = 36.0, hitch_sag_in = 0.6 WHERE id = 'ftr'; -- 2018+ Isuzu FTR
UPDATE trucks SET ball_h_in = 37.0, hitch_sag_in = 0.6 WHERE id = 'hl6'; -- 2021+ Hino L6
UPDATE trucks SET ball_h_in = 39.0, hitch_sag_in = 0.6 WHERE id = 'm2'; -- 2002+ Freightliner M2 106
UPDATE trucks SET ball_h_in = 33, hitch_sag_in = 0.6 WHERE id = 'imv'; -- 2018+ International MV
UPDATE trucks SET ball_h_in = 23.0, hitch_sag_in = 1.7 WHERE id = 'uhpk'; -- U-Haul rental pickup
UPDATE trucks SET ball_h_in = 18.0, hitch_sag_in = 0.6 WHERE id = 'uh10'; -- U-Haul rental 10 ft truck
UPDATE trucks SET ball_h_in = 22.0, hitch_sag_in = 0.6 WHERE id = 'uh15'; -- U-Haul rental 15 ft truck
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 0.6 WHERE id = 'uh20'; -- U-Haul rental 20 ft truck
UPDATE trucks SET ball_h_in = 24.0, hitch_sag_in = 0.6 WHERE id = 'uh26'; -- U-Haul rental 26 ft truck
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 1.0 WHERE id = 'ent34'; -- Enterprise rental 3/4-ton pickup
UPDATE trucks SET ball_h_in = 27.0, hitch_sag_in = 0.8 WHERE id = 'ent1t'; -- Enterprise rental 1-ton pickup

INSERT INTO truck_estimated_fields (truck_id, field) VALUES
 ('tac24sr5', 'hitchh'),
 ('tac24sr5', 'sag'),
 ('tac24trd', 'hitchh'),
 ('tac24trd', 'sag'),
 ('tac16', 'hitchh'),
 ('tac16', 'sag'),
 ('col23lt', 'hitchh'),
 ('col23lt', 'sag'),
 ('col23z71', 'hitchh'),
 ('col23z71', 'sag'),
 ('col23zr2', 'hitchh'),
 ('col23zr2', 'sag'),
 ('col15', 'hitchh'),
 ('col15', 'sag'),
 ('rng24', 'hitchh'),
 ('rng24', 'sag'),
 ('rng19', 'hitchh'),
 ('rng19', 'sag'),
 ('fro22', 'hitchh'),
 ('fro22', 'sag'),
 ('gla20', 'hitchh'),
 ('gla20', 'sag'),
 ('rid24', 'hitchh'),
 ('rid24', 'sag'),
 ('mav22', 'hitchh'),
 ('mav22', 'sag'),
 ('ram25bh57', 'hitchh'),
 ('ram25bh57', 'sag'),
 ('ram25bh64', 'hitchh'),
 ('ram25bh64', 'sag'),
 ('ram25v6', 'hitchh'),
 ('ram25v6', 'sag'),
 ('ram25lar', 'hitchh'),
 ('ram25lar', 'sag'),
 ('ram25reb', 'hitchh'),
 ('ram25reb', 'sag'),
 ('ram25lim', 'hitchh'),
 ('ram25lim', 'sag'),
 ('ram25tq', 'hitchh'),
 ('ram25tq', 'sag'),
 ('ram25tc', 'hitchh'),
 ('ram25tc', 'sag'),
 ('ram19', 'hitchh'),
 ('ram19', 'sag'),
 ('f15xl', 'hitchh'),
 ('f15xl', 'sag'),
 ('f15lar', 'hitchh'),
 ('f15lar', 'sag'),
 ('f15pb', 'hitchh'),
 ('f15pb', 'sag'),
 ('f15max', 'hitchh'),
 ('f15max', 'sag'),
 ('f15g13', 'hitchh'),
 ('f15g13', 'sag'),
 ('f15ltg', 'hitchh'),
 ('f15ltg', 'sag'),
 ('sil25ltz', 'hitchh'),
 ('sil25ltz', 'sag'),
 ('sil25cus', 'hitchh'),
 ('sil25cus', 'sag'),
 ('sil25dmx', 'hitchh'),
 ('sil25dmx', 'sag'),
 ('sil14', 'hitchh'),
 ('sil14', 'sag'),
 ('tun22lim', 'hitchh'),
 ('tun22lim', 'sag'),
 ('tun22plt', 'hitchh'),
 ('tun22plt', 'sag'),
 ('tun14', 'hitchh'),
 ('tun14', 'sag'),
 ('tit20', 'hitchh'),
 ('tit20', 'sag'),
 ('r1t', 'hitchh'),
 ('r1t', 'sag'),
 ('ram25hd64', 'hitchh'),
 ('ram25hd64', 'sag'),
 ('ram25hd8', 'hitchh'),
 ('ram25hd8', 'sag'),
 ('ram21reg', 'hitchh'),
 ('ram21reg', 'sag'),
 ('ram21mega', 'hitchh'),
 ('ram21mega', 'sag'),
 ('ram25hemi', 'hitchh'),
 ('ram25hemi', 'sag'),
 ('f25xl2', 'hitchh'),
 ('f25xl2', 'sag'),
 ('f25xl8', 'hitchh'),
 ('f25xl8', 'sag'),
 ('f25plat', 'hitchh'),
 ('f25plat', 'sag'),
 ('f25psd', 'hitchh'),
 ('f25psd', 'sag'),
 ('s25gas2', 'hitchh'),
 ('s25gas2', 'sag'),
 ('s25gas4', 'hitchh'),
 ('s25gas4', 'sag'),
 ('s25wt', 'hitchh'),
 ('s25wt', 'sag'),
 ('s25dmx', 'hitchh'),
 ('s25dmx', 'sag'),
 ('ram25s64', 'hitchh'),
 ('ram25s64', 'sag'),
 ('ram25s8', 'hitchh'),
 ('ram25s8', 'sag'),
 ('ram25d8', 'hitchh'),
 ('ram25d8', 'sag'),
 ('f35xl', 'hitchh'),
 ('f35xl', 'sag'),
 ('f35lar', 'hitchh'),
 ('f35lar', 'sag'),
 ('f35drw', 'hitchh'),
 ('f35drw', 'sag'),
 ('s35drw', 'hitchh'),
 ('s35drw', 'sag'),
 ('tah25lsr', 'hitchh'),
 ('tah25lsr', 'sag'),
 ('tah25ls4', 'hitchh'),
 ('tah25ls4', 'sag'),
 ('sub21', 'hitchh'),
 ('sub21', 'sag'),
 ('exp25', 'hitchh'),
 ('exp25', 'sag'),
 ('seq23', 'hitchh'),
 ('seq23', 'sag'),
 ('wag25', 'hitchh'),
 ('wag25', 'sag'),
 ('gc22', 'hitchh'),
 ('gc22', 'sag'),
 ('4r25', 'hitchh'),
 ('4r25', 'sag'),
 ('exl20', 'hitchh'),
 ('exl20', 'sag'),
 ('rav419', 'hitchh'),
 ('rav419', 'sag'),
 ('rav4h', 'hitchh'),
 ('rav4h', 'sag'),
 ('rav406', 'hitchh'),
 ('rav406', 'sag'),
 ('crv23', 'hitchh'),
 ('crv23', 'sag'),
 ('crv07', 'hitchh'),
 ('crv07', 'sag'),
 ('rog21', 'hitchh'),
 ('rog21', 'sag'),
 ('esc20', 'hitchh'),
 ('esc20', 'sag'),
 ('esc01', 'hitchh'),
 ('esc01', 'sag'),
 ('bsp21', 'hitchh'),
 ('bsp21', 'sag'),
 ('equ25', 'hitchh'),
 ('equ25', 'sag'),
 ('tuc22', 'hitchh'),
 ('tuc22', 'sag'),
 ('spo23', 'hitchh'),
 ('spo23', 'sag'),
 ('for19', 'hitchh'),
 ('for19', 'sag'),
 ('out20', 'hitchh'),
 ('out20', 'sag'),
 ('cx5', 'hitchh'),
 ('cx5', 'sag'),
 ('cx50', 'hitchh'),
 ('cx50', 'sag'),
 ('com17', 'hitchh'),
 ('com17', 'sag'),
 ('chkl', 'hitchh'),
 ('chkl', 'sag'),
 ('xj', 'hitchh'),
 ('xj', 'sag'),
 ('tig18', 'hitchh'),
 ('tig18', 'sag'),
 ('mody', 'hitchh'),
 ('mody', 'sag'),
 ('hig20', 'hitchh'),
 ('hig20', 'sag'),
 ('hig08', 'hitchh'),
 ('hig08', 'sag'),
 ('pil23', 'hitchh'),
 ('pil23', 'sag'),
 ('pil16', 'hitchh'),
 ('pil16', 'sag'),
 ('pas19', 'hitchh'),
 ('pas19', 'sag'),
 ('tel20', 'hitchh'),
 ('tel20', 'sag'),
 ('pal20', 'hitchh'),
 ('pal20', 'sag'),
 ('sf24', 'hitchh'),
 ('sf24', 'sag'),
 ('sor21', 'hitchh'),
 ('sor21', 'sag'),
 ('asc19', 'hitchh'),
 ('asc19', 'sag'),
 ('tra24', 'hitchh'),
 ('tra24', 'sag'),
 ('pat22', 'hitchh'),
 ('pat22', 'sag'),
 ('atl18', 'hitchh'),
 ('atl18', 'sag'),
 ('cx90', 'hitchh'),
 ('cx90', 'sag'),
 ('edg15', 'hitchh'),
 ('edg15', 'sag'),
 ('gc11', 'hitchh'),
 ('gc11', 'sag'),
 ('gc05', 'hitchh'),
 ('gc05', 'sag'),
 ('zj', 'hitchh'),
 ('zj', 'sag'),
 ('dur11', 'hitchh'),
 ('dur11', 'sag'),
 ('mdx22', 'hitchh'),
 ('mdx22', 'sag'),
 ('x5', 'hitchh'),
 ('x5', 'sag'),
 ('q7', 'hitchh'),
 ('q7', 'sag'),
 ('gle', 'hitchh'),
 ('gle', 'sag'),
 ('xc90', 'hitchh'),
 ('xc90', 'sag'),
 ('def20', 'hitchh'),
 ('def20', 'sag'),
 ('rr22', 'hitchh'),
 ('rr22', 'sag'),
 ('rx23', 'hitchh'),
 ('rx23', 'sag'),
 ('r1s', 'hitchh'),
 ('r1s', 'sag'),
 ('modx', 'hitchh'),
 ('modx', 'sag'),
 ('tah15', 'hitchh'),
 ('tah15', 'sag'),
 ('tah07', 'hitchh'),
 ('tah07', 'sag'),
 ('tah00', 'hitchh'),
 ('tah00', 'sag'),
 ('tah95', 'hitchh'),
 ('tah95', 'sag'),
 ('sub00', 'hitchh'),
 ('sub00', 'sag'),
 ('sub92', 'hitchh'),
 ('sub92', 'sag'),
 ('yuk21', 'hitchh'),
 ('yuk21', 'sag'),
 ('exp18', 'hitchh'),
 ('exp18', 'sag'),
 ('exp03', 'hitchh'),
 ('exp03', 'sag'),
 ('exc00', 'hitchh'),
 ('exc00', 'sag'),
 ('exp91', 'hitchh'),
 ('exp91', 'sag'),
 ('exp02', 'hitchh'),
 ('exp02', 'sag'),
 ('nav18', 'hitchh'),
 ('nav18', 'sag'),
 ('arm17', 'hitchh'),
 ('arm17', 'sag'),
 ('seq08', 'hitchh'),
 ('seq08', 'sag'),
 ('lc08', 'hitchh'),
 ('lc08', 'sag'),
 ('lc24', 'hitchh'),
 ('lc24', 'sag'),
 ('lx22', 'hitchh'),
 ('lx22', 'sag'),
 ('gx24', 'hitchh'),
 ('gx24', 'sag'),
 ('4r10', 'hitchh'),
 ('4r10', 'sag'),
 ('4r03', 'hitchh'),
 ('4r03', 'sag'),
 ('4r96', 'hitchh'),
 ('4r96', 'sag'),
 ('bro21', 'hitchh'),
 ('bro21', 'sag'),
 ('wrl18', 'hitchh'),
 ('wrl18', 'sag'),
 ('wrl07', 'hitchh'),
 ('wrl07', 'sag'),
 ('xte05', 'hitchh'),
 ('xte05', 'sag'),
 ('fjc', 'hitchh'),
 ('fjc', 'sag'),
 ('blz95', 'hitchh'),
 ('blz95', 'sag'),
 ('dur04', 'hitchh'),
 ('dur04', 'sag'),
 ('f15_92', 'hitchh'),
 ('f15_92', 'sag'),
 ('f15_97', 'hitchh'),
 ('f15_97', 'sag'),
 ('f15_04', 'hitchh'),
 ('f15_04', 'sag'),
 ('f15_09', 'hitchh'),
 ('f15_09', 'sag'),
 ('ck88', 'hitchh'),
 ('ck88', 'sag'),
 ('sil99', 'hitchh'),
 ('sil99', 'sag'),
 ('sil07', 'hitchh'),
 ('sil07', 'sag'),
 ('sie25', 'hitchh'),
 ('sie25', 'sag'),
 ('ram94', 'hitchh'),
 ('ram94', 'sag'),
 ('ram02', 'hitchh'),
 ('ram02', 'sag'),
 ('ram09', 'hitchh'),
 ('ram09', 'sag'),
 ('tun00', 'hitchh'),
 ('tun00', 'sag'),
 ('tun07', 'hitchh'),
 ('tun07', 'sag'),
 ('tit04', 'hitchh'),
 ('tit04', 'sag'),
 ('tac95', 'hitchh'),
 ('tac95', 'sag'),
 ('tac05', 'hitchh'),
 ('tac05', 'sag'),
 ('rng93', 'hitchh'),
 ('rng93', 'sag'),
 ('s10', 'hitchh'),
 ('s10', 'sag'),
 ('dak97', 'hitchh'),
 ('dak97', 'sag'),
 ('col04', 'hitchh'),
 ('col04', 'sag'),
 ('fro05', 'hitchh'),
 ('fro05', 'sag'),
 ('rid17', 'hitchh'),
 ('rid17', 'sag'),
 ('sc22', 'hitchh'),
 ('sc22', 'sag'),
 ('f25_90', 'hitchh'),
 ('f25_90', 'sag'),
 ('f25_99', 'hitchh'),
 ('f25_99', 'sag'),
 ('f25_03', 'hitchh'),
 ('f25_03', 'sag'),
 ('f25_08', 'hitchh'),
 ('f25_08', 'sag'),
 ('f25_11', 'hitchh'),
 ('f25_11', 'sag'),
 ('f25_17', 'hitchh'),
 ('f25_17', 'sag'),
 ('ck25', 'hitchh'),
 ('ck25', 'sag'),
 ('gm01hd', 'hitchh'),
 ('gm01hd', 'sag'),
 ('gm07hd', 'hitchh'),
 ('gm07hd', 'sag'),
 ('gm11hd', 'hitchh'),
 ('gm11hd', 'sag'),
 ('sie25hd', 'hitchh'),
 ('sie25hd', 'sag'),
 ('ram94hd', 'hitchh'),
 ('ram94hd', 'sag'),
 ('ram98hd', 'hitchh'),
 ('ram98hd', 'sag'),
 ('ram03hd', 'hitchh'),
 ('ram03hd', 'sag'),
 ('ram10hd', 'hitchh'),
 ('ram10hd', 'sag'),
 ('rampw', 'hitchh'),
 ('rampw', 'sag'),
 ('f35_99', 'hitchh'),
 ('f35_99', 'sag'),
 ('f35_11', 'hitchh'),
 ('f35_11', 'sag'),
 ('f35_17', 'hitchh'),
 ('f35_17', 'sag'),
 ('ram94_35', 'hitchh'),
 ('ram94_35', 'sag'),
 ('ram10_35', 'hitchh'),
 ('ram10_35', 'sag'),
 ('gm11_35', 'hitchh'),
 ('gm11_35', 'sag'),
 ('f45_23', 'hitchh'),
 ('f45_23', 'sag'),
 ('ram35ho', 'hitchh'),
 ('ram35ho', 'sag'),
 ('tr150', 'hitchh'),
 ('tr150', 'sag'),
 ('tr250', 'hitchh'),
 ('tr250', 'sag'),
 ('tr350', 'hitchh'),
 ('tr350', 'sag'),
 ('tr350hd', 'hitchh'),
 ('tr350hd', 'sag'),
 ('spr25', 'hitchh'),
 ('spr25', 'sag'),
 ('spr35', 'hitchh'),
 ('spr35', 'sag'),
 ('spr07', 'hitchh'),
 ('spr07', 'sag'),
 ('pm25', 'hitchh'),
 ('pm25', 'sag'),
 ('pm35', 'hitchh'),
 ('pm35', 'sag'),
 ('xpr25', 'hitchh'),
 ('xpr25', 'sag'),
 ('xpr35', 'hitchh'),
 ('xpr35', 'sag'),
 ('e350', 'hitchh'),
 ('e350', 'sag'),
 ('nv25', 'hitchh'),
 ('nv25', 'sag'),
 ('e450', 'hitchh'),
 ('e450', 'sag'),
 ('f45c', 'hitchh'),
 ('f45c', 'sag'),
 ('f55c', 'hitchh'),
 ('f55c', 'sag'),
 ('f60c', 'hitchh'),
 ('f60c', 'sag'),
 ('f45_99', 'hitchh'),
 ('f45_99', 'sag'),
 ('f650', 'hitchh'),
 ('f650', 'sag'),
 ('r45c', 'hitchh'),
 ('r45c', 'sag'),
 ('r55c', 'hitchh'),
 ('r55c', 'sag'),
 ('s45hd', 'hitchh'),
 ('s45hd', 'sag'),
 ('s55hd', 'hitchh'),
 ('s55hd', 'sag'),
 ('s65hd', 'hitchh'),
 ('s65hd', 'sag'),
 ('kod', 'hitchh'),
 ('kod', 'sag'),
 ('npr', 'hitchh'),
 ('npr', 'sag'),
 ('nqr', 'hitchh'),
 ('nqr', 'sag'),
 ('nrr', 'hitchh'),
 ('nrr', 'sag'),
 ('ftr', 'hitchh'),
 ('ftr', 'sag'),
 ('hl6', 'hitchh'),
 ('hl6', 'sag'),
 ('m2', 'hitchh'),
 ('m2', 'sag'),
 ('imv', 'hitchh'),
 ('imv', 'sag'),
 ('uhpk', 'hitchh'),
 ('uhpk', 'sag'),
 ('uh10', 'hitchh'),
 ('uh10', 'sag'),
 ('uh15', 'hitchh'),
 ('uh15', 'sag'),
 ('uh20', 'hitchh'),
 ('uh20', 'sag'),
 ('uh26', 'hitchh'),
 ('uh26', 'sag'),
 ('ent34', 'hitchh'),
 ('ent34', 'sag'),
 ('ent1t', 'hitchh'),
 ('ent1t', 'sag');

UPDATE trailers SET coupler_h_in = 17 WHERE id = 'uh48'; -- U-Haul 4×8 cargo (UV)
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'uh58'; -- U-Haul 5×8 cargo (AV)
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'uh510'; -- U-Haul 5×10 cargo (MV)
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'uh612'; -- U-Haul 6×12 cargo (RV)
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'uhu58'; -- U-Haul 5×8 utility
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'uhrt'; -- U-Haul 5×9 utility with ramp (RT)
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'uhro'; -- U-Haul 6×12 utility (RO)
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'uhho'; -- U-Haul 6×12 utility with ramp (HO)
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'uhat'; -- U-Haul auto transport (AT)
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'u58'; -- 5×8 utility, single axle
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'util'; -- 6×12 utility, single axle
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'u714'; -- 7×14 utility, tandem
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'u718'; -- 7×18 landscape, tandem 10K
UPDATE trailers SET coupler_h_in = 19 WHERE id = 'd610'; -- 6×10 dump, tandem
UPDATE trailers SET coupler_h_in = 19 WHERE id = 'd714'; -- 7×14 dump, tandem 14K
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'e610'; -- 6×10 enclosed, single axle
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'e612'; -- 6×12 enclosed, single axle
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'e714'; -- 7×14 enclosed, tandem
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'enc'; -- 7×16 enclosed cargo, tandem
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'e820'; -- 8.5×20 enclosed, tandem
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'e824'; -- 8.5×24 enclosed car hauler
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'e828'; -- 8.5×28 enclosed, tandem 14K
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'c16'; -- 16 ft car hauler, tandem
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'car'; -- 18 ft car hauler, tandem
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'c20'; -- 20 ft car hauler, tandem
UPDATE trailers SET coupler_h_in = 19 WHERE id = 'c22t'; -- 22 ft tilt equipment, tandem 14K
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt16'; -- 16 ft travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt19'; -- 19 ft travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt22'; -- 22 ft travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt'; -- 24 ft travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt26'; -- 26 ft bunkhouse travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt30'; -- 30 ft travel trailer
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'tt33'; -- 33 ft travel trailer
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'b14'; -- 14 ft jon / utility boat
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'b18'; -- 18 ft fishing boat
UPDATE trailers SET coupler_h_in = 16 WHERE id = 'boat'; -- 20 ft boat trailer
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'b22p'; -- 22 ft pontoon
UPDATE trailers SET coupler_h_in = 17 WHERE id = 'b24w'; -- 24 ft wake boat, tandem
UPDATE trailers SET coupler_h_in = 52 WHERE id = 'f26'; -- 26 ft fifth wheel
UPDATE trailers SET coupler_h_in = 52 WHERE id = 'fw'; -- 30 ft fifth wheel
UPDATE trailers SET coupler_h_in = 52 WHERE id = 'f35'; -- 35 ft fifth wheel
UPDATE trailers SET coupler_h_in = 52 WHERE id = 'f40'; -- 40 ft toy hauler fifth wheel
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'g205'; -- 20+5 gooseneck flatbed
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr1'; -- 1-horse bumper pull (steel)
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr2s'; -- 2-horse straight load bumper pull (steel, tack room)
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr2a'; -- 2-horse slant bumper pull (aluminum)
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr2d'; -- 2-horse slant bumper pull, dressing room
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr3a'; -- 3-horse slant bumper pull (Exiss Express class)
UPDATE trailers SET coupler_h_in = 20 WHERE id = 'hr3h'; -- 3-horse slant bumper pull, 7½ ft wide, dressing room
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr2g'; -- 2-horse slant gooseneck, dressing room
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr3g'; -- 3-horse slant gooseneck (Exiss Express GN class)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr4g'; -- 4-horse slant gooseneck (Exiss Express GN class)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr4gh'; -- 4-horse slant gooseneck, 7½ ft wide, dressing room
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr6g'; -- 6-horse slant gooseneck
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr2lq'; -- 2-horse gooseneck, living quarters (8 ft short wall)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr3lq'; -- 3-horse gooseneck, living quarters (12–15 ft)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'hr4lq'; -- 4-horse gooseneck, living quarters (14–16 ft)
UPDATE trailers SET coupler_h_in = 19 WHERE id = 'st16'; -- 16 ft stock trailer, bumper pull (steel)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'st24'; -- 24 ft stock trailer, gooseneck (steel)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'gn'; -- 25+5 gooseneck flatbed
UPDATE trailers SET coupler_h_in = 18 WHERE id = 'uhth'; -- U-Haul 16 ft toy hauler (flatbed)
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'g325'; -- 32+5 gooseneck flatbed
UPDATE trailers SET coupler_h_in = 44 WHERE id = 'g24l'; -- 24 ft livestock gooseneck
