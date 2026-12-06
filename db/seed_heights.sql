-- Heights for every tow vehicle and trailer (schema v3), in inches. Built on top of seed.sql by tools/build-db.mjs.
-- trucks.height_in: overall unladen height (top of the box on box trucks). trucks.floor_in: load floor above the
-- ground (bed floor, cargo floor, box deck or flatbed deck). trucks.cargo_h_in: inside bed depth on pickups, cargo-area
-- interior height on vans and SUVs, box interior height on box trucks; 0 on an open flatbed.
-- Published figures where the maker or rental company lists them (U-Haul truck sheets, Ford, Ram, Toyota, Chevrolet);
-- class-typical values otherwise, flagged in truck_estimated_fields as 'ht', 'floorh' and 'cargoh'.
-- trailers.deck_h_in: deck or floor above the ground. trailers.interior_h_in: interior height of an enclosed, camper or
-- horse trailer, side height of an open one, 0 for a flat deck. Trailer heights are typical for the size and type.

UPDATE trucks SET height_in = 73.8, floor_in = 34, cargo_h_in = 20.2 WHERE id = 'tac24sr5'; -- 2024+ Toyota Tacoma
UPDATE trucks SET height_in = 74.7, floor_in = 35, cargo_h_in = 20.2 WHERE id = 'tac24trd'; -- 2024+ Toyota Tacoma
UPDATE trucks SET height_in = 70.6, floor_in = 32, cargo_h_in = 19.1 WHERE id = 'tac16'; -- 2016–2023 Toyota Tacoma
UPDATE trucks SET height_in = 77.3, floor_in = 34, cargo_h_in = 20.7 WHERE id = 'col23lt'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET height_in = 78, floor_in = 34, cargo_h_in = 20.7 WHERE id = 'col23z71'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET height_in = 80.4, floor_in = 36, cargo_h_in = 20.7 WHERE id = 'col23zr2'; -- 2023+ Chevrolet Colorado
UPDATE trucks SET height_in = 70.6, floor_in = 32, cargo_h_in = 20.3 WHERE id = 'col15'; -- 2015–2022 Chevrolet Colorado
UPDATE trucks SET height_in = 74.4, floor_in = 34, cargo_h_in = 20.2 WHERE id = 'rng24'; -- 2024+ Ford Ranger
UPDATE trucks SET height_in = 71.1, floor_in = 32.5, cargo_h_in = 20.2 WHERE id = 'rng19'; -- 2019–2023 Ford Ranger
UPDATE trucks SET height_in = 72.2, floor_in = 33, cargo_h_in = 18.9 WHERE id = 'fro22'; -- 2022+ Nissan Frontier
UPDATE trucks SET height_in = 73.1, floor_in = 34, cargo_h_in = 17.6 WHERE id = 'gla20'; -- 2020+ Jeep Gladiator
UPDATE trucks SET height_in = 70.8, floor_in = 30.5, cargo_h_in = 20.1 WHERE id = 'rid24'; -- 2024+ Honda Ridgeline
UPDATE trucks SET height_in = 69.2, floor_in = 30.5, cargo_h_in = 20 WHERE id = 'mav22'; -- 2022+ Ford Maverick
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram25bh57'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram25bh64'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram25v6'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram25lar'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 78.4, floor_in = 36, cargo_h_in = 20.1 WHERE id = 'ram25reb'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram25lim'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 76.3, floor_in = 33.5, cargo_h_in = 20.1 WHERE id = 'ram25tq'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 76.3, floor_in = 33.5, cargo_h_in = 20.1 WHERE id = 'ram25tc'; -- 2025+ Ram 1500
UPDATE trucks SET height_in = 77.6, floor_in = 35, cargo_h_in = 20.1 WHERE id = 'ram19'; -- 2019–2024 Ram 1500
UPDATE trucks SET height_in = 75.6, floor_in = 33, cargo_h_in = 21.4 WHERE id = 'f15xl'; -- 2021+ Ford F-150
UPDATE trucks SET height_in = 77.2, floor_in = 35, cargo_h_in = 21.4 WHERE id = 'f15lar'; -- 2021+ Ford F-150
UPDATE trucks SET height_in = 77.2, floor_in = 35, cargo_h_in = 21.4 WHERE id = 'f15pb'; -- 2021+ Ford F-150
UPDATE trucks SET height_in = 77.2, floor_in = 35, cargo_h_in = 21.4 WHERE id = 'f15max'; -- 2021+ Ford F-150
UPDATE trucks SET height_in = 77.2, floor_in = 35, cargo_h_in = 21.4 WHERE id = 'f15g13'; -- 2015–2020 Ford F-150
UPDATE trucks SET height_in = 78.3, floor_in = 35, cargo_h_in = 21.4 WHERE id = 'f15ltg'; -- 2022+ Ford F-150 Lightning
UPDATE trucks SET height_in = 75.5, floor_in = 34.5, cargo_h_in = 22.4 WHERE id = 'sil25ltz'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET height_in = 75.5, floor_in = 34.5, cargo_h_in = 22.4 WHERE id = 'sil25cus'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET height_in = 75.5, floor_in = 34.5, cargo_h_in = 22.4 WHERE id = 'sil25dmx'; -- 2019+ Chevrolet Silverado 1500
UPDATE trucks SET height_in = 74.2, floor_in = 34, cargo_h_in = 22 WHERE id = 'sil14'; -- 2014–2018 Chevrolet Silverado 1500
UPDATE trucks SET height_in = 78, floor_in = 35.5, cargo_h_in = 20.9 WHERE id = 'tun22lim'; -- 2022+ Toyota Tundra
UPDATE trucks SET height_in = 78, floor_in = 35.5, cargo_h_in = 20.9 WHERE id = 'tun22plt'; -- 2022+ Toyota Tundra
UPDATE trucks SET height_in = 76, floor_in = 35, cargo_h_in = 22.2 WHERE id = 'tun14'; -- 2014–2021 Toyota Tundra
UPDATE trucks SET height_in = 77.4, floor_in = 35.5, cargo_h_in = 20.6 WHERE id = 'tit20'; -- 2020–2024 Nissan Titan
UPDATE trucks SET height_in = 77.3, floor_in = 36, cargo_h_in = 18.4 WHERE id = 'r1t'; -- 2022+ Rivian R1T
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25hd64'; -- 2025+ Ram 2500
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25hd8'; -- 2025+ Ram 2500
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram21reg'; -- 2019–2024 Ram 2500
UPDATE trucks SET height_in = 80.6, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram21mega'; -- 2019–2024 Ram 2500
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25hemi'; -- 2019+ Ram 2500
UPDATE trucks SET height_in = 78.8, floor_in = 35.5, cargo_h_in = 21.6 WHERE id = 'f25xl2'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f25xl8'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f25plat'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f25psd'; -- 2023+ Ford F-250 Super Duty
UPDATE trucks SET height_in = 78.4, floor_in = 36, cargo_h_in = 22.4 WHERE id = 's25gas2'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 79.8, floor_in = 37.5, cargo_h_in = 22.4 WHERE id = 's25gas4'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 78.4, floor_in = 36, cargo_h_in = 22.4 WHERE id = 's25wt'; -- 2020+ Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 79.8, floor_in = 37.5, cargo_h_in = 22.4 WHERE id = 's25dmx'; -- 2024+ Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25s64'; -- 2025+ Ram 3500
UPDATE trucks SET height_in = 80.2, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25s8'; -- 2025+ Ram 3500
UPDATE trucks SET height_in = 79.4, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram25d8'; -- 2025+ Ram 3500
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f35xl'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f35lar'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f35drw'; -- 2023+ Ford F-350 Super Duty
UPDATE trucks SET height_in = 79.8, floor_in = 37.5, cargo_h_in = 22.4 WHERE id = 's35drw'; -- 2024+ Chevrolet Silverado 3500HD
UPDATE trucks SET height_in = 75.9, floor_in = 31.5, cargo_h_in = 37.5 WHERE id = 'tah25lsr'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET height_in = 75.9, floor_in = 31.5, cargo_h_in = 37.5 WHERE id = 'tah25ls4'; -- 2021+ Chevrolet Tahoe
UPDATE trucks SET height_in = 75.9, floor_in = 31.5, cargo_h_in = 37.5 WHERE id = 'sub21'; -- 2021+ Chevrolet Suburban
UPDATE trucks SET height_in = 76.5, floor_in = 31.5, cargo_h_in = 38 WHERE id = 'exp25'; -- 2025+ Ford Expedition
UPDATE trucks SET height_in = 77.9, floor_in = 33, cargo_h_in = 35 WHERE id = 'seq23'; -- 2023+ Toyota Sequoia
UPDATE trucks SET height_in = 76.3, floor_in = 32, cargo_h_in = 38 WHERE id = 'wag25'; -- 2025+ Jeep Wagoneer
UPDATE trucks SET height_in = 70.8, floor_in = 30.5, cargo_h_in = 33 WHERE id = 'gc22'; -- 2022+ Jeep Grand Cherokee
UPDATE trucks SET height_in = 73.8, floor_in = 32, cargo_h_in = 35 WHERE id = '4r25'; -- 2025+ Toyota 4Runner
UPDATE trucks SET height_in = 69.9, floor_in = 30, cargo_h_in = 33 WHERE id = 'exl20'; -- 2020+ Ford Explorer
UPDATE trucks SET height_in = 67, floor_in = 29, cargo_h_in = 31 WHERE id = 'rav419'; -- 2019+ Toyota RAV4
UPDATE trucks SET height_in = 67, floor_in = 29, cargo_h_in = 31 WHERE id = 'rav4h'; -- 2019+ Toyota RAV4 Hybrid
UPDATE trucks SET height_in = 66.3, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'rav406'; -- 2006–2012 Toyota RAV4
UPDATE trucks SET height_in = 66.5, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'crv23'; -- 2023+ Honda CR-V
UPDATE trucks SET height_in = 66.5, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'crv07'; -- 2007–2011 Honda CR-V
UPDATE trucks SET height_in = 66.5, floor_in = 29, cargo_h_in = 31 WHERE id = 'rog21'; -- 2021+ Nissan Rogue
UPDATE trucks SET height_in = 66.1, floor_in = 29, cargo_h_in = 30 WHERE id = 'esc20'; -- 2020+ Ford Escape
UPDATE trucks SET height_in = 69.2, floor_in = 29, cargo_h_in = 33 WHERE id = 'esc01'; -- 2001–2007 Ford Escape
UPDATE trucks SET height_in = 70.2, floor_in = 30, cargo_h_in = 33 WHERE id = 'bsp21'; -- 2021+ Ford Bronco Sport
UPDATE trucks SET height_in = 66.9, floor_in = 29, cargo_h_in = 31 WHERE id = 'equ25'; -- 2025+ Chevrolet Equinox
UPDATE trucks SET height_in = 66.1, floor_in = 29, cargo_h_in = 31 WHERE id = 'tuc22'; -- 2022+ Hyundai Tucson
UPDATE trucks SET height_in = 66.9, floor_in = 29, cargo_h_in = 31 WHERE id = 'spo23'; -- 2023+ Kia Sportage
UPDATE trucks SET height_in = 68.1, floor_in = 28.5, cargo_h_in = 33 WHERE id = 'for19'; -- 2019+ Subaru Forester
UPDATE trucks SET height_in = 66.1, floor_in = 28.5, cargo_h_in = 30 WHERE id = 'out20'; -- 2020+ Subaru Outback
UPDATE trucks SET height_in = 65.4, floor_in = 28.5, cargo_h_in = 30 WHERE id = 'cx5'; -- 2017–2025 Mazda CX-5
UPDATE trucks SET height_in = 63.9, floor_in = 28, cargo_h_in = 29 WHERE id = 'cx50'; -- 2023+ Mazda CX-50
UPDATE trucks SET height_in = 65.5, floor_in = 29, cargo_h_in = 31 WHERE id = 'com17'; -- 2017+ Jeep Compass
UPDATE trucks SET height_in = 67.8, floor_in = 29.5, cargo_h_in = 32 WHERE id = 'chkl'; -- 2014–2023 Jeep Cherokee (KL)
UPDATE trucks SET height_in = 64, floor_in = 28, cargo_h_in = 33 WHERE id = 'xj'; -- 1990–2001 Jeep Cherokee (XJ)
UPDATE trucks SET height_in = 66.3, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'tig18'; -- 2018–2024 Volkswagen Tiguan
UPDATE trucks SET height_in = 63.9, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'mody'; -- 2020+ Tesla Model Y
UPDATE trucks SET height_in = 68.1, floor_in = 30, cargo_h_in = 32 WHERE id = 'hig20'; -- 2020+ Toyota Highlander
UPDATE trucks SET height_in = 69.3, floor_in = 30, cargo_h_in = 33 WHERE id = 'hig08'; -- 2008–2019 Toyota Highlander
UPDATE trucks SET height_in = 71.5, floor_in = 30.5, cargo_h_in = 33 WHERE id = 'pil23'; -- 2023+ Honda Pilot
UPDATE trucks SET height_in = 70.6, floor_in = 30, cargo_h_in = 33 WHERE id = 'pil16'; -- 2016–2022 Honda Pilot
UPDATE trucks SET height_in = 72, floor_in = 30.5, cargo_h_in = 33 WHERE id = 'pas19'; -- 2019+ Honda Passport
UPDATE trucks SET height_in = 68.9, floor_in = 30, cargo_h_in = 33 WHERE id = 'tel20'; -- 2020+ Kia Telluride
UPDATE trucks SET height_in = 69.9, floor_in = 30, cargo_h_in = 33 WHERE id = 'pal20'; -- 2020+ Hyundai Palisade
UPDATE trucks SET height_in = 69.3, floor_in = 30.5, cargo_h_in = 34 WHERE id = 'sf24'; -- 2024+ Hyundai Santa Fe
UPDATE trucks SET height_in = 66.7, floor_in = 29.5, cargo_h_in = 32 WHERE id = 'sor21'; -- 2021+ Kia Sorento
UPDATE trucks SET height_in = 71.6, floor_in = 30, cargo_h_in = 33 WHERE id = 'asc19'; -- 2019+ Subaru Ascent
UPDATE trucks SET height_in = 71.5, floor_in = 30.5, cargo_h_in = 33 WHERE id = 'tra24'; -- 2024+ Chevrolet Traverse
UPDATE trucks SET height_in = 71, floor_in = 30, cargo_h_in = 33 WHERE id = 'pat22'; -- 2022+ Nissan Pathfinder
UPDATE trucks SET height_in = 70.2, floor_in = 30, cargo_h_in = 33 WHERE id = 'atl18'; -- 2018+ Volkswagen Atlas
UPDATE trucks SET height_in = 68.7, floor_in = 30, cargo_h_in = 32 WHERE id = 'cx90'; -- 2024+ Mazda CX-90
UPDATE trucks SET height_in = 68.6, floor_in = 29.5, cargo_h_in = 32 WHERE id = 'edg15'; -- 2015–2024 Ford Edge
UPDATE trucks SET height_in = 69.4, floor_in = 30.5, cargo_h_in = 34 WHERE id = 'gc11'; -- 2011–2021 Jeep Grand Cherokee (WK2)
UPDATE trucks SET height_in = 68.3, floor_in = 30, cargo_h_in = 34 WHERE id = 'gc05'; -- 2005–2010 Jeep Grand Cherokee (WK)
UPDATE trucks SET height_in = 64.9, floor_in = 28.5, cargo_h_in = 33 WHERE id = 'zj'; -- 1993–1998 Jeep Grand Cherokee (ZJ)
UPDATE trucks SET height_in = 70.9, floor_in = 30.5, cargo_h_in = 33 WHERE id = 'dur11'; -- 2011+ Dodge Durango
UPDATE trucks SET height_in = 67.4, floor_in = 29.5, cargo_h_in = 31 WHERE id = 'mdx22'; -- 2022+ Acura MDX
UPDATE trucks SET height_in = 69, floor_in = 30, cargo_h_in = 32 WHERE id = 'x5'; -- 2019+ BMW X5
UPDATE trucks SET height_in = 68.5, floor_in = 29.5, cargo_h_in = 32 WHERE id = 'q7'; -- 2017+ Audi Q7
UPDATE trucks SET height_in = 70.7, floor_in = 30, cargo_h_in = 32 WHERE id = 'gle'; -- 2020+ Mercedes-Benz GLE
UPDATE trucks SET height_in = 69.9, floor_in = 30, cargo_h_in = 32 WHERE id = 'xc90'; -- 2016+ Volvo XC90
UPDATE trucks SET height_in = 77.4, floor_in = 32, cargo_h_in = 37 WHERE id = 'def20'; -- 2020+ Land Rover Defender
UPDATE trucks SET height_in = 73.6, floor_in = 31, cargo_h_in = 34 WHERE id = 'rr22'; -- 2022+ Range Rover
UPDATE trucks SET height_in = 67.3, floor_in = 29.5, cargo_h_in = 31 WHERE id = 'rx23'; -- 2023+ Lexus RX
UPDATE trucks SET height_in = 71.5, floor_in = 31, cargo_h_in = 34 WHERE id = 'r1s'; -- 2022+ Rivian R1S
UPDATE trucks SET height_in = 66.3, floor_in = 28.5, cargo_h_in = 31 WHERE id = 'modx'; -- 2016+ Tesla Model X
UPDATE trucks SET height_in = 74.4, floor_in = 31.5, cargo_h_in = 38 WHERE id = 'tah15'; -- 2015–2020 Chevrolet Tahoe
UPDATE trucks SET height_in = 76.9, floor_in = 33, cargo_h_in = 39.5 WHERE id = 'tah07'; -- 2007–2014 Chevrolet Tahoe
UPDATE trucks SET height_in = 76.9, floor_in = 33, cargo_h_in = 39.5 WHERE id = 'tah00'; -- 2000–2006 Chevrolet Tahoe
UPDATE trucks SET height_in = 72.8, floor_in = 32, cargo_h_in = 39 WHERE id = 'tah95'; -- 1995–1999 Chevrolet Tahoe
UPDATE trucks SET height_in = 76.8, floor_in = 33, cargo_h_in = 39.5 WHERE id = 'sub00'; -- 2000–2013 Chevrolet Suburban 2500
UPDATE trucks SET height_in = 73.7, floor_in = 32, cargo_h_in = 39 WHERE id = 'sub92'; -- 1992–1999 Chevrolet Suburban 2500
UPDATE trucks SET height_in = 76.5, floor_in = 31.5, cargo_h_in = 37.5 WHERE id = 'yuk21'; -- 2021+ GMC Yukon / Cadillac Escalade
UPDATE trucks SET height_in = 76.4, floor_in = 31.5, cargo_h_in = 38 WHERE id = 'exp18'; -- 2018–2024 Ford Expedition
UPDATE trucks SET height_in = 77.6, floor_in = 32, cargo_h_in = 39 WHERE id = 'exp03'; -- 2003–2017 Ford Expedition
UPDATE trucks SET height_in = 80.2, floor_in = 34, cargo_h_in = 41 WHERE id = 'exc00'; -- 2000–2005 Ford Excursion
UPDATE trucks SET height_in = 67.5, floor_in = 29, cargo_h_in = 34 WHERE id = 'exp91'; -- 1991–2001 Ford Explorer
UPDATE trucks SET height_in = 72, floor_in = 30, cargo_h_in = 35 WHERE id = 'exp02'; -- 2002–2010 Ford Explorer
UPDATE trucks SET height_in = 76.4, floor_in = 31.5, cargo_h_in = 38 WHERE id = 'nav18'; -- 2018+ Lincoln Navigator
UPDATE trucks SET height_in = 75.8, floor_in = 31.5, cargo_h_in = 37 WHERE id = 'arm17'; -- 2017–2024 Nissan Armada / Infiniti QX80
UPDATE trucks SET height_in = 77, floor_in = 32, cargo_h_in = 38 WHERE id = 'seq08'; -- 2008–2022 Toyota Sequoia
UPDATE trucks SET height_in = 74, floor_in = 32, cargo_h_in = 37 WHERE id = 'lc08'; -- 2008–2021 Toyota Land Cruiser (200)
UPDATE trucks SET height_in = 73.4, floor_in = 32, cargo_h_in = 36 WHERE id = 'lc24'; -- 2024+ Toyota Land Cruiser (250)
UPDATE trucks SET height_in = 74.6, floor_in = 32, cargo_h_in = 36 WHERE id = 'lx22'; -- 2022+ Lexus LX 600
UPDATE trucks SET height_in = 74.4, floor_in = 32, cargo_h_in = 36 WHERE id = 'gx24'; -- 2024+ Lexus GX 550
UPDATE trucks SET height_in = 71.5, floor_in = 31.5, cargo_h_in = 35 WHERE id = '4r10'; -- 2010–2024 Toyota 4Runner
UPDATE trucks SET height_in = 71.1, floor_in = 31, cargo_h_in = 35 WHERE id = '4r03'; -- 2003–2009 Toyota 4Runner
UPDATE trucks SET height_in = 67.5, floor_in = 30, cargo_h_in = 33 WHERE id = '4r96'; -- 1996–2002 Toyota 4Runner
UPDATE trucks SET height_in = 73, floor_in = 31, cargo_h_in = 37 WHERE id = 'bro21'; -- 2021+ Ford Bronco
UPDATE trucks SET height_in = 73.6, floor_in = 31, cargo_h_in = 38 WHERE id = 'wrl18'; -- 2018+ Jeep Wrangler (JL)
UPDATE trucks SET height_in = 70.9, floor_in = 30, cargo_h_in = 37 WHERE id = 'wrl07'; -- 2007–2018 Jeep Wrangler (JK)
UPDATE trucks SET height_in = 74.4, floor_in = 31, cargo_h_in = 36 WHERE id = 'xte05'; -- 2005–2015 Nissan Xterra
UPDATE trucks SET height_in = 71.6, floor_in = 30.5, cargo_h_in = 36 WHERE id = 'fjc'; -- 2007–2014 Toyota FJ Cruiser
UPDATE trucks SET height_in = 64.9, floor_in = 28, cargo_h_in = 32 WHERE id = 'blz95'; -- 1995–2005 Chevrolet Blazer (S-10)
UPDATE trucks SET height_in = 74.3, floor_in = 31, cargo_h_in = 36 WHERE id = 'dur04'; -- 2004–2009 Dodge Durango
UPDATE trucks SET height_in = 74.5, floor_in = 33, cargo_h_in = 19.5 WHERE id = 'f15_92'; -- 1992–1996 Ford F-150
UPDATE trucks SET height_in = 74, floor_in = 33, cargo_h_in = 20 WHERE id = 'f15_97'; -- 1997–2003 Ford F-150
UPDATE trucks SET height_in = 76, floor_in = 34.5, cargo_h_in = 22 WHERE id = 'f15_04'; -- 2004–2008 Ford F-150
UPDATE trucks SET height_in = 76.5, floor_in = 35, cargo_h_in = 22.4 WHERE id = 'f15_09'; -- 2009–2014 Ford F-150
UPDATE trucks SET height_in = 74, floor_in = 32.5, cargo_h_in = 20 WHERE id = 'ck88'; -- 1988–1998 Chevrolet C/K 1500
UPDATE trucks SET height_in = 73.8, floor_in = 33, cargo_h_in = 20 WHERE id = 'sil99'; -- 1999–2006 Chevrolet Silverado 1500
UPDATE trucks SET height_in = 73.9, floor_in = 33.5, cargo_h_in = 20 WHERE id = 'sil07'; -- 2007–2013 Chevrolet Silverado 1500
UPDATE trucks SET height_in = 78.4, floor_in = 36, cargo_h_in = 22.4 WHERE id = 'sie25'; -- 2019+ GMC Sierra 1500
UPDATE trucks SET height_in = 74.9, floor_in = 33, cargo_h_in = 20 WHERE id = 'ram94'; -- 1994–2001 Dodge Ram 1500
UPDATE trucks SET height_in = 75.9, floor_in = 34, cargo_h_in = 20 WHERE id = 'ram02'; -- 2002–2008 Dodge Ram 1500
UPDATE trucks SET height_in = 76.9, floor_in = 34.5, cargo_h_in = 20 WHERE id = 'ram09'; -- 2009–2018 Ram 1500
UPDATE trucks SET height_in = 71.7, floor_in = 32, cargo_h_in = 18.5 WHERE id = 'tun00'; -- 2000–2006 Toyota Tundra
UPDATE trucks SET height_in = 76, floor_in = 35, cargo_h_in = 22.2 WHERE id = 'tun07'; -- 2007–2013 Toyota Tundra
UPDATE trucks SET height_in = 76.3, floor_in = 35, cargo_h_in = 20 WHERE id = 'tit04'; -- 2004–2015 Nissan Titan
UPDATE trucks SET height_in = 67.6, floor_in = 29, cargo_h_in = 16.5 WHERE id = 'tac95'; -- 1995–2004 Toyota Tacoma
UPDATE trucks SET height_in = 70.1, floor_in = 32, cargo_h_in = 18.5 WHERE id = 'tac05'; -- 2005–2015 Toyota Tacoma
UPDATE trucks SET height_in = 67, floor_in = 29, cargo_h_in = 16.5 WHERE id = 'rng93'; -- 1993–2011 Ford Ranger
UPDATE trucks SET height_in = 63.9, floor_in = 28, cargo_h_in = 16.5 WHERE id = 's10'; -- 1994–2004 Chevrolet S-10
UPDATE trucks SET height_in = 68.7, floor_in = 31, cargo_h_in = 17.5 WHERE id = 'dak97'; -- 1997–2004 Dodge Dakota
UPDATE trucks SET height_in = 68.6, floor_in = 31, cargo_h_in = 18.5 WHERE id = 'col04'; -- 2004–2012 Chevrolet Colorado
UPDATE trucks SET height_in = 70.1, floor_in = 32, cargo_h_in = 18.4 WHERE id = 'fro05'; -- 2005–2021 Nissan Frontier
UPDATE trucks SET height_in = 70.8, floor_in = 30.5, cargo_h_in = 20.1 WHERE id = 'rid17'; -- 2017–2023 Honda Ridgeline
UPDATE trucks SET height_in = 66.7, floor_in = 30, cargo_h_in = 19.3 WHERE id = 'sc22'; -- 2022+ Hyundai Santa Cruz
UPDATE trucks SET height_in = 76, floor_in = 35, cargo_h_in = 19.5 WHERE id = 'f25_90'; -- 1992–1997 Ford F-250
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f25_99'; -- 1999–2003 Ford F-250 Super Duty
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f25_03'; -- 2003–2007 Ford F-250 Super Duty
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f25_08'; -- 2008–2010 Ford F-250 Super Duty
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f25_11'; -- 2011–2016 Ford F-250 Super Duty
UPDATE trucks SET height_in = 81.1, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f25_17'; -- 2017–2022 Ford F-250 Super Duty
UPDATE trucks SET height_in = 75.5, floor_in = 35, cargo_h_in = 20 WHERE id = 'ck25'; -- 1988–2000 Chevrolet C/K 2500
UPDATE trucks SET height_in = 77.4, floor_in = 36.5, cargo_h_in = 20 WHERE id = 'gm01hd'; -- 2001–2006 Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 77.4, floor_in = 36.5, cargo_h_in = 20 WHERE id = 'gm07hd'; -- 2007–2010 Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 78.4, floor_in = 37, cargo_h_in = 22 WHERE id = 'gm11hd'; -- 2011–2019 Chevrolet Silverado 2500HD
UPDATE trucks SET height_in = 80.7, floor_in = 38, cargo_h_in = 22.4 WHERE id = 'sie25hd'; -- 2020+ GMC Sierra 2500HD
UPDATE trucks SET height_in = 77, floor_in = 36, cargo_h_in = 20 WHERE id = 'ram94hd'; -- 1994–1998 Dodge Ram 2500
UPDATE trucks SET height_in = 77, floor_in = 36, cargo_h_in = 20 WHERE id = 'ram98hd'; -- 1998–2002 Dodge Ram 2500
UPDATE trucks SET height_in = 78.6, floor_in = 37, cargo_h_in = 20 WHERE id = 'ram03hd'; -- 2003–2009 Dodge Ram 2500
UPDATE trucks SET height_in = 78.9, floor_in = 37.5, cargo_h_in = 20 WHERE id = 'ram10hd'; -- 2010–2018 Ram 2500
UPDATE trucks SET height_in = 80.9, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'rampw'; -- 2017+ Ram 2500 Power Wagon
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f35_99'; -- 1999–2007 Ford F-350 Super Duty DRW
UPDATE trucks SET height_in = 80.3, floor_in = 38, cargo_h_in = 20.5 WHERE id = 'f35_11'; -- 2011–2016 Ford F-350 Super Duty DRW
UPDATE trucks SET height_in = 81.1, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f35_17'; -- 2017–2022 Ford F-350 Super Duty DRW
UPDATE trucks SET height_in = 77, floor_in = 36, cargo_h_in = 20 WHERE id = 'ram94_35'; -- 1994–2002 Dodge Ram 3500 DRW
UPDATE trucks SET height_in = 78.9, floor_in = 37.5, cargo_h_in = 20 WHERE id = 'ram10_35'; -- 2010–2018 Ram 3500 DRW
UPDATE trucks SET height_in = 78.4, floor_in = 37, cargo_h_in = 22 WHERE id = 'gm11_35'; -- 2011–2019 Chevrolet Silverado 3500HD DRW
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'f45_23'; -- 2023+ Ford F-450 Super Duty pickup
UPDATE trucks SET height_in = 79.4, floor_in = 38, cargo_h_in = 20.1 WHERE id = 'ram35ho'; -- 2023+ Ram 3500 High Output
UPDATE trucks SET height_in = 100.2, floor_in = 28, cargo_h_in = 72 WHERE id = 'tr150'; -- 2015+ Ford Transit 150
UPDATE trucks SET height_in = 109.4, floor_in = 28, cargo_h_in = 81.5 WHERE id = 'tr250'; -- 2015+ Ford Transit 250
UPDATE trucks SET height_in = 100.2, floor_in = 28, cargo_h_in = 72 WHERE id = 'tr350'; -- 2015+ Ford Transit 350
UPDATE trucks SET height_in = 110.4, floor_in = 29, cargo_h_in = 81.5 WHERE id = 'tr350hd'; -- 2015+ Ford Transit 350HD
UPDATE trucks SET height_in = 110.9, floor_in = 28, cargo_h_in = 79 WHERE id = 'spr25'; -- 2019+ Mercedes-Benz Sprinter 2500
UPDATE trucks SET height_in = 111.5, floor_in = 30, cargo_h_in = 79 WHERE id = 'spr35'; -- 2019+ Mercedes-Benz Sprinter 3500XD
UPDATE trucks SET height_in = 108.3, floor_in = 28, cargo_h_in = 75 WHERE id = 'spr07'; -- 2007–2018 Mercedes-Benz / Freightliner Sprinter 2500
UPDATE trucks SET height_in = 102.1, floor_in = 21, cargo_h_in = 77.6 WHERE id = 'pm25'; -- 2014+ Ram ProMaster 2500
UPDATE trucks SET height_in = 102.1, floor_in = 21.5, cargo_h_in = 77.6 WHERE id = 'pm35'; -- 2014+ Ram ProMaster 3500
UPDATE trucks SET height_in = 84.2, floor_in = 31, cargo_h_in = 53.4 WHERE id = 'xpr25'; -- 1996+ Chevrolet Express / GMC Savana 2500
UPDATE trucks SET height_in = 84.6, floor_in = 31, cargo_h_in = 53.4 WHERE id = 'xpr35'; -- 1996+ Chevrolet Express 3500
UPDATE trucks SET height_in = 84.3, floor_in = 30, cargo_h_in = 52 WHERE id = 'e350'; -- 1992–2014 Ford E-350 Econoline
UPDATE trucks SET height_in = 107.3, floor_in = 28, cargo_h_in = 76.9 WHERE id = 'nv25'; -- 2012–2021 Nissan NV2500 / NV3500
UPDATE trucks SET height_in = 124, floor_in = 34, cargo_h_in = 84 WHERE id = 'e450'; -- 2008+ Ford E-450 cutaway
UPDATE trucks SET height_in = 81, floor_in = 40, cargo_h_in = 0 WHERE id = 'f45c'; -- 2023+ Ford F-450 chassis cab
UPDATE trucks SET height_in = 81, floor_in = 40, cargo_h_in = 0 WHERE id = 'f55c'; -- 2023+ Ford F-550 chassis cab
UPDATE trucks SET height_in = 82, floor_in = 41, cargo_h_in = 0 WHERE id = 'f60c'; -- 2022+ Ford F-600 chassis cab
UPDATE trucks SET height_in = 81, floor_in = 40, cargo_h_in = 0 WHERE id = 'f45_99'; -- 1999–2016 Ford F-450 / F-550 chassis cab
UPDATE trucks SET height_in = 150, floor_in = 46, cargo_h_in = 96 WHERE id = 'f650'; -- 2016+ Ford F-650
UPDATE trucks SET height_in = 81, floor_in = 40, cargo_h_in = 0 WHERE id = 'r45c'; -- 2019+ Ram 4500 chassis cab
UPDATE trucks SET height_in = 81, floor_in = 40, cargo_h_in = 0 WHERE id = 'r55c'; -- 2019+ Ram 5500 chassis cab
UPDATE trucks SET height_in = 88, floor_in = 42, cargo_h_in = 0 WHERE id = 's45hd'; -- 2019+ Chevrolet Silverado 4500HD
UPDATE trucks SET height_in = 88, floor_in = 42, cargo_h_in = 0 WHERE id = 's55hd'; -- 2019+ Chevrolet Silverado 5500HD
UPDATE trucks SET height_in = 90, floor_in = 43, cargo_h_in = 0 WHERE id = 's65hd'; -- 2019+ Chevrolet Silverado 6500HD
UPDATE trucks SET height_in = 96, floor_in = 44, cargo_h_in = 0 WHERE id = 'kod'; -- 2003–2009 Chevrolet Kodiak / GMC TopKick C4500–C5500
UPDATE trucks SET height_in = 132, floor_in = 40, cargo_h_in = 84 WHERE id = 'npr'; -- 2016+ Isuzu NPR-HD
UPDATE trucks SET height_in = 136, floor_in = 41, cargo_h_in = 90 WHERE id = 'nqr'; -- 2016+ Isuzu NQR
UPDATE trucks SET height_in = 140, floor_in = 42, cargo_h_in = 96 WHERE id = 'nrr'; -- 2016+ Isuzu NRR
UPDATE trucks SET height_in = 150, floor_in = 47, cargo_h_in = 98 WHERE id = 'ftr'; -- 2018+ Isuzu FTR
UPDATE trucks SET height_in = 152, floor_in = 48, cargo_h_in = 100 WHERE id = 'hl6'; -- 2021+ Hino L6
UPDATE trucks SET height_in = 162, floor_in = 50, cargo_h_in = 102 WHERE id = 'm2'; -- 2002+ Freightliner M2 106
UPDATE trucks SET height_in = 104, floor_in = 46, cargo_h_in = 0 WHERE id = 'imv'; -- 2018+ International MV
UPDATE trucks SET height_in = 75.5, floor_in = 34.5, cargo_h_in = 22.4 WHERE id = 'uhpk'; -- U-Haul rental pickup
UPDATE trucks SET height_in = 108, floor_in = 29, cargo_h_in = 73 WHERE id = 'uh10'; -- U-Haul rental 10 ft truck
UPDATE trucks SET height_in = 132, floor_in = 33, cargo_h_in = 86 WHERE id = 'uh15'; -- U-Haul rental 15 ft truck
UPDATE trucks SET height_in = 132, floor_in = 35, cargo_h_in = 85 WHERE id = 'uh20'; -- U-Haul rental 20 ft truck
UPDATE trucks SET height_in = 144, floor_in = 35, cargo_h_in = 99 WHERE id = 'uh26'; -- U-Haul rental 26 ft truck
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'ent34'; -- Enterprise rental 3/4-ton pickup
UPDATE trucks SET height_in = 81.3, floor_in = 38.5, cargo_h_in = 21.6 WHERE id = 'ent1t'; -- Enterprise rental 1-ton pickup

INSERT INTO truck_estimated_fields (truck_id, field) VALUES
 ('tac24sr5', 'floorh'),
 ('tac24trd', 'floorh'),
 ('tac16', 'ht'),
 ('tac16', 'floorh'),
 ('tac16', 'cargoh'),
 ('col23lt', 'ht'),
 ('col23lt', 'floorh'),
 ('col23lt', 'cargoh'),
 ('col23z71', 'ht'),
 ('col23z71', 'floorh'),
 ('col23z71', 'cargoh'),
 ('col23zr2', 'ht'),
 ('col23zr2', 'floorh'),
 ('col23zr2', 'cargoh'),
 ('col15', 'ht'),
 ('col15', 'floorh'),
 ('col15', 'cargoh'),
 ('rng24', 'ht'),
 ('rng24', 'floorh'),
 ('rng24', 'cargoh'),
 ('rng19', 'ht'),
 ('rng19', 'floorh'),
 ('rng19', 'cargoh'),
 ('fro22', 'ht'),
 ('fro22', 'floorh'),
 ('fro22', 'cargoh'),
 ('gla20', 'ht'),
 ('gla20', 'floorh'),
 ('gla20', 'cargoh'),
 ('rid24', 'ht'),
 ('rid24', 'floorh'),
 ('rid24', 'cargoh'),
 ('mav22', 'ht'),
 ('mav22', 'floorh'),
 ('mav22', 'cargoh'),
 ('ram25bh57', 'floorh'),
 ('ram25bh57', 'cargoh'),
 ('ram25bh64', 'floorh'),
 ('ram25bh64', 'cargoh'),
 ('ram25v6', 'floorh'),
 ('ram25v6', 'cargoh'),
 ('ram25lar', 'floorh'),
 ('ram25lar', 'cargoh'),
 ('ram25reb', 'ht'),
 ('ram25reb', 'floorh'),
 ('ram25reb', 'cargoh'),
 ('ram25lim', 'floorh'),
 ('ram25lim', 'cargoh'),
 ('ram25tq', 'ht'),
 ('ram25tq', 'floorh'),
 ('ram25tq', 'cargoh'),
 ('ram25tc', 'ht'),
 ('ram25tc', 'floorh'),
 ('ram25tc', 'cargoh'),
 ('ram19', 'floorh'),
 ('ram19', 'cargoh'),
 ('f15xl', 'ht'),
 ('f15lar', 'ht'),
 ('f15pb', 'ht'),
 ('f15max', 'ht'),
 ('f15g13', 'ht'),
 ('f15g13', 'floorh'),
 ('f15ltg', 'ht'),
 ('f15ltg', 'floorh'),
 ('sil25ltz', 'floorh'),
 ('sil25ltz', 'cargoh'),
 ('sil25cus', 'floorh'),
 ('sil25cus', 'cargoh'),
 ('sil25dmx', 'floorh'),
 ('sil25dmx', 'cargoh'),
 ('sil14', 'ht'),
 ('sil14', 'floorh'),
 ('sil14', 'cargoh'),
 ('tun22lim', 'ht'),
 ('tun22lim', 'floorh'),
 ('tun22lim', 'cargoh'),
 ('tun22plt', 'ht'),
 ('tun22plt', 'floorh'),
 ('tun22plt', 'cargoh'),
 ('tun14', 'ht'),
 ('tun14', 'floorh'),
 ('tun14', 'cargoh'),
 ('tit20', 'ht'),
 ('tit20', 'floorh'),
 ('tit20', 'cargoh'),
 ('r1t', 'ht'),
 ('r1t', 'floorh'),
 ('r1t', 'cargoh'),
 ('ram25hd64', 'floorh'),
 ('ram25hd64', 'cargoh'),
 ('ram25hd8', 'floorh'),
 ('ram25hd8', 'cargoh'),
 ('ram21reg', 'floorh'),
 ('ram21reg', 'cargoh'),
 ('ram21mega', 'ht'),
 ('ram21mega', 'floorh'),
 ('ram21mega', 'cargoh'),
 ('ram25hemi', 'floorh'),
 ('ram25hemi', 'cargoh'),
 ('f25xl2', 'floorh'),
 ('f25xl2', 'cargoh'),
 ('f25xl8', 'floorh'),
 ('f25xl8', 'cargoh'),
 ('f25plat', 'floorh'),
 ('f25plat', 'cargoh'),
 ('f25psd', 'floorh'),
 ('f25psd', 'cargoh'),
 ('s25gas2', 'ht'),
 ('s25gas2', 'floorh'),
 ('s25gas2', 'cargoh'),
 ('s25gas4', 'ht'),
 ('s25gas4', 'floorh'),
 ('s25gas4', 'cargoh'),
 ('s25wt', 'ht'),
 ('s25wt', 'floorh'),
 ('s25wt', 'cargoh'),
 ('s25dmx', 'ht'),
 ('s25dmx', 'floorh'),
 ('s25dmx', 'cargoh'),
 ('ram25s64', 'floorh'),
 ('ram25s64', 'cargoh'),
 ('ram25s8', 'floorh'),
 ('ram25s8', 'cargoh'),
 ('ram25d8', 'ht'),
 ('ram25d8', 'floorh'),
 ('ram25d8', 'cargoh'),
 ('f35xl', 'floorh'),
 ('f35xl', 'cargoh'),
 ('f35lar', 'floorh'),
 ('f35lar', 'cargoh'),
 ('f35drw', 'floorh'),
 ('f35drw', 'cargoh'),
 ('s35drw', 'ht'),
 ('s35drw', 'floorh'),
 ('s35drw', 'cargoh'),
 ('tah25lsr', 'ht'),
 ('tah25lsr', 'floorh'),
 ('tah25lsr', 'cargoh'),
 ('tah25ls4', 'ht'),
 ('tah25ls4', 'floorh'),
 ('tah25ls4', 'cargoh'),
 ('sub21', 'ht'),
 ('sub21', 'floorh'),
 ('sub21', 'cargoh'),
 ('exp25', 'ht'),
 ('exp25', 'floorh'),
 ('exp25', 'cargoh'),
 ('seq23', 'ht'),
 ('seq23', 'floorh'),
 ('seq23', 'cargoh'),
 ('wag25', 'ht'),
 ('wag25', 'floorh'),
 ('wag25', 'cargoh'),
 ('gc22', 'ht'),
 ('gc22', 'floorh'),
 ('gc22', 'cargoh'),
 ('4r25', 'ht'),
 ('4r25', 'floorh'),
 ('4r25', 'cargoh'),
 ('exl20', 'ht'),
 ('exl20', 'floorh'),
 ('exl20', 'cargoh'),
 ('rav419', 'ht'),
 ('rav419', 'floorh'),
 ('rav419', 'cargoh'),
 ('rav4h', 'ht'),
 ('rav4h', 'floorh'),
 ('rav4h', 'cargoh'),
 ('rav406', 'ht'),
 ('rav406', 'floorh'),
 ('rav406', 'cargoh'),
 ('crv23', 'ht'),
 ('crv23', 'floorh'),
 ('crv23', 'cargoh'),
 ('crv07', 'ht'),
 ('crv07', 'floorh'),
 ('crv07', 'cargoh'),
 ('rog21', 'ht'),
 ('rog21', 'floorh'),
 ('rog21', 'cargoh'),
 ('esc20', 'ht'),
 ('esc20', 'floorh'),
 ('esc20', 'cargoh'),
 ('esc01', 'ht'),
 ('esc01', 'floorh'),
 ('esc01', 'cargoh'),
 ('bsp21', 'ht'),
 ('bsp21', 'floorh'),
 ('bsp21', 'cargoh'),
 ('equ25', 'ht'),
 ('equ25', 'floorh'),
 ('equ25', 'cargoh'),
 ('tuc22', 'ht'),
 ('tuc22', 'floorh'),
 ('tuc22', 'cargoh'),
 ('spo23', 'ht'),
 ('spo23', 'floorh'),
 ('spo23', 'cargoh'),
 ('for19', 'ht'),
 ('for19', 'floorh'),
 ('for19', 'cargoh'),
 ('out20', 'ht'),
 ('out20', 'floorh'),
 ('out20', 'cargoh'),
 ('cx5', 'ht'),
 ('cx5', 'floorh'),
 ('cx5', 'cargoh'),
 ('cx50', 'ht'),
 ('cx50', 'floorh'),
 ('cx50', 'cargoh'),
 ('com17', 'ht'),
 ('com17', 'floorh'),
 ('com17', 'cargoh'),
 ('chkl', 'ht'),
 ('chkl', 'floorh'),
 ('chkl', 'cargoh'),
 ('xj', 'ht'),
 ('xj', 'floorh'),
 ('xj', 'cargoh'),
 ('tig18', 'ht'),
 ('tig18', 'floorh'),
 ('tig18', 'cargoh'),
 ('mody', 'ht'),
 ('mody', 'floorh'),
 ('mody', 'cargoh'),
 ('hig20', 'ht'),
 ('hig20', 'floorh'),
 ('hig20', 'cargoh'),
 ('hig08', 'ht'),
 ('hig08', 'floorh'),
 ('hig08', 'cargoh'),
 ('pil23', 'ht'),
 ('pil23', 'floorh'),
 ('pil23', 'cargoh'),
 ('pil16', 'ht'),
 ('pil16', 'floorh'),
 ('pil16', 'cargoh'),
 ('pas19', 'ht'),
 ('pas19', 'floorh'),
 ('pas19', 'cargoh'),
 ('tel20', 'ht'),
 ('tel20', 'floorh'),
 ('tel20', 'cargoh'),
 ('pal20', 'ht'),
 ('pal20', 'floorh'),
 ('pal20', 'cargoh'),
 ('sf24', 'ht'),
 ('sf24', 'floorh'),
 ('sf24', 'cargoh'),
 ('sor21', 'ht'),
 ('sor21', 'floorh'),
 ('sor21', 'cargoh'),
 ('asc19', 'ht'),
 ('asc19', 'floorh'),
 ('asc19', 'cargoh'),
 ('tra24', 'ht'),
 ('tra24', 'floorh'),
 ('tra24', 'cargoh'),
 ('pat22', 'ht'),
 ('pat22', 'floorh'),
 ('pat22', 'cargoh'),
 ('atl18', 'ht'),
 ('atl18', 'floorh'),
 ('atl18', 'cargoh'),
 ('cx90', 'ht'),
 ('cx90', 'floorh'),
 ('cx90', 'cargoh'),
 ('edg15', 'ht'),
 ('edg15', 'floorh'),
 ('edg15', 'cargoh'),
 ('gc11', 'ht'),
 ('gc11', 'floorh'),
 ('gc11', 'cargoh'),
 ('gc05', 'ht'),
 ('gc05', 'floorh'),
 ('gc05', 'cargoh'),
 ('zj', 'ht'),
 ('zj', 'floorh'),
 ('zj', 'cargoh'),
 ('dur11', 'ht'),
 ('dur11', 'floorh'),
 ('dur11', 'cargoh'),
 ('mdx22', 'ht'),
 ('mdx22', 'floorh'),
 ('mdx22', 'cargoh'),
 ('x5', 'ht'),
 ('x5', 'floorh'),
 ('x5', 'cargoh'),
 ('q7', 'ht'),
 ('q7', 'floorh'),
 ('q7', 'cargoh'),
 ('gle', 'ht'),
 ('gle', 'floorh'),
 ('gle', 'cargoh'),
 ('xc90', 'ht'),
 ('xc90', 'floorh'),
 ('xc90', 'cargoh'),
 ('def20', 'ht'),
 ('def20', 'floorh'),
 ('def20', 'cargoh'),
 ('rr22', 'ht'),
 ('rr22', 'floorh'),
 ('rr22', 'cargoh'),
 ('rx23', 'ht'),
 ('rx23', 'floorh'),
 ('rx23', 'cargoh'),
 ('r1s', 'ht'),
 ('r1s', 'floorh'),
 ('r1s', 'cargoh'),
 ('modx', 'ht'),
 ('modx', 'floorh'),
 ('modx', 'cargoh'),
 ('tah15', 'ht'),
 ('tah15', 'floorh'),
 ('tah15', 'cargoh'),
 ('tah07', 'ht'),
 ('tah07', 'floorh'),
 ('tah07', 'cargoh'),
 ('tah00', 'ht'),
 ('tah00', 'floorh'),
 ('tah00', 'cargoh'),
 ('tah95', 'ht'),
 ('tah95', 'floorh'),
 ('tah95', 'cargoh'),
 ('sub00', 'ht'),
 ('sub00', 'floorh'),
 ('sub00', 'cargoh'),
 ('sub92', 'ht'),
 ('sub92', 'floorh'),
 ('sub92', 'cargoh'),
 ('yuk21', 'ht'),
 ('yuk21', 'floorh'),
 ('yuk21', 'cargoh'),
 ('exp18', 'ht'),
 ('exp18', 'floorh'),
 ('exp18', 'cargoh'),
 ('exp03', 'ht'),
 ('exp03', 'floorh'),
 ('exp03', 'cargoh'),
 ('exc00', 'ht'),
 ('exc00', 'floorh'),
 ('exc00', 'cargoh'),
 ('exp91', 'ht'),
 ('exp91', 'floorh'),
 ('exp91', 'cargoh'),
 ('exp02', 'ht'),
 ('exp02', 'floorh'),
 ('exp02', 'cargoh'),
 ('nav18', 'ht'),
 ('nav18', 'floorh'),
 ('nav18', 'cargoh'),
 ('arm17', 'ht'),
 ('arm17', 'floorh'),
 ('arm17', 'cargoh'),
 ('seq08', 'ht'),
 ('seq08', 'floorh'),
 ('seq08', 'cargoh'),
 ('lc08', 'ht'),
 ('lc08', 'floorh'),
 ('lc08', 'cargoh'),
 ('lc24', 'ht'),
 ('lc24', 'floorh'),
 ('lc24', 'cargoh'),
 ('lx22', 'ht'),
 ('lx22', 'floorh'),
 ('lx22', 'cargoh'),
 ('gx24', 'ht'),
 ('gx24', 'floorh'),
 ('gx24', 'cargoh'),
 ('4r10', 'ht'),
 ('4r10', 'floorh'),
 ('4r10', 'cargoh'),
 ('4r03', 'ht'),
 ('4r03', 'floorh'),
 ('4r03', 'cargoh'),
 ('4r96', 'ht'),
 ('4r96', 'floorh'),
 ('4r96', 'cargoh'),
 ('bro21', 'ht'),
 ('bro21', 'floorh'),
 ('bro21', 'cargoh'),
 ('wrl18', 'ht'),
 ('wrl18', 'floorh'),
 ('wrl18', 'cargoh'),
 ('wrl07', 'ht'),
 ('wrl07', 'floorh'),
 ('wrl07', 'cargoh'),
 ('xte05', 'ht'),
 ('xte05', 'floorh'),
 ('xte05', 'cargoh'),
 ('fjc', 'ht'),
 ('fjc', 'floorh'),
 ('fjc', 'cargoh'),
 ('blz95', 'ht'),
 ('blz95', 'floorh'),
 ('blz95', 'cargoh'),
 ('dur04', 'ht'),
 ('dur04', 'floorh'),
 ('dur04', 'cargoh'),
 ('f15_92', 'ht'),
 ('f15_92', 'floorh'),
 ('f15_92', 'cargoh'),
 ('f15_97', 'ht'),
 ('f15_97', 'floorh'),
 ('f15_97', 'cargoh'),
 ('f15_04', 'ht'),
 ('f15_04', 'floorh'),
 ('f15_04', 'cargoh'),
 ('f15_09', 'ht'),
 ('f15_09', 'floorh'),
 ('f15_09', 'cargoh'),
 ('ck88', 'ht'),
 ('ck88', 'floorh'),
 ('ck88', 'cargoh'),
 ('sil99', 'ht'),
 ('sil99', 'floorh'),
 ('sil99', 'cargoh'),
 ('sil07', 'ht'),
 ('sil07', 'floorh'),
 ('sil07', 'cargoh'),
 ('sie25', 'ht'),
 ('sie25', 'floorh'),
 ('sie25', 'cargoh'),
 ('ram94', 'ht'),
 ('ram94', 'floorh'),
 ('ram94', 'cargoh'),
 ('ram02', 'ht'),
 ('ram02', 'floorh'),
 ('ram02', 'cargoh'),
 ('ram09', 'ht'),
 ('ram09', 'floorh'),
 ('ram09', 'cargoh'),
 ('tun00', 'ht'),
 ('tun00', 'floorh'),
 ('tun00', 'cargoh'),
 ('tun07', 'ht'),
 ('tun07', 'floorh'),
 ('tun07', 'cargoh'),
 ('tit04', 'ht'),
 ('tit04', 'floorh'),
 ('tit04', 'cargoh'),
 ('tac95', 'ht'),
 ('tac95', 'floorh'),
 ('tac95', 'cargoh'),
 ('tac05', 'ht'),
 ('tac05', 'floorh'),
 ('tac05', 'cargoh'),
 ('rng93', 'ht'),
 ('rng93', 'floorh'),
 ('rng93', 'cargoh'),
 ('s10', 'ht'),
 ('s10', 'floorh'),
 ('s10', 'cargoh'),
 ('dak97', 'ht'),
 ('dak97', 'floorh'),
 ('dak97', 'cargoh'),
 ('col04', 'ht'),
 ('col04', 'floorh'),
 ('col04', 'cargoh'),
 ('fro05', 'ht'),
 ('fro05', 'floorh'),
 ('fro05', 'cargoh'),
 ('rid17', 'ht'),
 ('rid17', 'floorh'),
 ('rid17', 'cargoh'),
 ('sc22', 'ht'),
 ('sc22', 'floorh'),
 ('sc22', 'cargoh'),
 ('f25_90', 'ht'),
 ('f25_90', 'floorh'),
 ('f25_90', 'cargoh'),
 ('f25_99', 'ht'),
 ('f25_99', 'floorh'),
 ('f25_99', 'cargoh'),
 ('f25_03', 'ht'),
 ('f25_03', 'floorh'),
 ('f25_03', 'cargoh'),
 ('f25_08', 'ht'),
 ('f25_08', 'floorh'),
 ('f25_08', 'cargoh'),
 ('f25_11', 'ht'),
 ('f25_11', 'floorh'),
 ('f25_11', 'cargoh'),
 ('f25_17', 'ht'),
 ('f25_17', 'floorh'),
 ('f25_17', 'cargoh'),
 ('ck25', 'ht'),
 ('ck25', 'floorh'),
 ('ck25', 'cargoh'),
 ('gm01hd', 'ht'),
 ('gm01hd', 'floorh'),
 ('gm01hd', 'cargoh'),
 ('gm07hd', 'ht'),
 ('gm07hd', 'floorh'),
 ('gm07hd', 'cargoh'),
 ('gm11hd', 'ht'),
 ('gm11hd', 'floorh'),
 ('gm11hd', 'cargoh'),
 ('sie25hd', 'ht'),
 ('sie25hd', 'floorh'),
 ('sie25hd', 'cargoh'),
 ('ram94hd', 'ht'),
 ('ram94hd', 'floorh'),
 ('ram94hd', 'cargoh'),
 ('ram98hd', 'ht'),
 ('ram98hd', 'floorh'),
 ('ram98hd', 'cargoh'),
 ('ram03hd', 'ht'),
 ('ram03hd', 'floorh'),
 ('ram03hd', 'cargoh'),
 ('ram10hd', 'ht'),
 ('ram10hd', 'floorh'),
 ('ram10hd', 'cargoh'),
 ('rampw', 'ht'),
 ('rampw', 'floorh'),
 ('rampw', 'cargoh'),
 ('f35_99', 'ht'),
 ('f35_99', 'floorh'),
 ('f35_99', 'cargoh'),
 ('f35_11', 'ht'),
 ('f35_11', 'floorh'),
 ('f35_11', 'cargoh'),
 ('f35_17', 'ht'),
 ('f35_17', 'floorh'),
 ('f35_17', 'cargoh'),
 ('ram94_35', 'ht'),
 ('ram94_35', 'floorh'),
 ('ram94_35', 'cargoh'),
 ('ram10_35', 'ht'),
 ('ram10_35', 'floorh'),
 ('ram10_35', 'cargoh'),
 ('gm11_35', 'ht'),
 ('gm11_35', 'floorh'),
 ('gm11_35', 'cargoh'),
 ('f45_23', 'floorh'),
 ('f45_23', 'cargoh'),
 ('ram35ho', 'ht'),
 ('ram35ho', 'floorh'),
 ('ram35ho', 'cargoh'),
 ('tr150', 'floorh'),
 ('tr250', 'floorh'),
 ('tr350', 'floorh'),
 ('tr350', 'cargoh'),
 ('tr350hd', 'floorh'),
 ('tr350hd', 'cargoh'),
 ('spr25', 'floorh'),
 ('spr25', 'cargoh'),
 ('spr35', 'ht'),
 ('spr35', 'floorh'),
 ('spr35', 'cargoh'),
 ('spr07', 'ht'),
 ('spr07', 'floorh'),
 ('spr07', 'cargoh'),
 ('xpr25', 'ht'),
 ('xpr25', 'floorh'),
 ('xpr25', 'cargoh'),
 ('xpr35', 'ht'),
 ('xpr35', 'floorh'),
 ('xpr35', 'cargoh'),
 ('e350', 'ht'),
 ('e350', 'floorh'),
 ('e350', 'cargoh'),
 ('nv25', 'ht'),
 ('nv25', 'floorh'),
 ('nv25', 'cargoh'),
 ('e450', 'ht'),
 ('e450', 'floorh'),
 ('e450', 'cargoh'),
 ('f45c', 'ht'),
 ('f45c', 'floorh'),
 ('f45c', 'cargoh'),
 ('f55c', 'ht'),
 ('f55c', 'floorh'),
 ('f55c', 'cargoh'),
 ('f60c', 'ht'),
 ('f60c', 'floorh'),
 ('f60c', 'cargoh'),
 ('f45_99', 'ht'),
 ('f45_99', 'floorh'),
 ('f45_99', 'cargoh'),
 ('f650', 'ht'),
 ('f650', 'floorh'),
 ('f650', 'cargoh'),
 ('r45c', 'ht'),
 ('r45c', 'floorh'),
 ('r45c', 'cargoh'),
 ('r55c', 'ht'),
 ('r55c', 'floorh'),
 ('r55c', 'cargoh'),
 ('s45hd', 'ht'),
 ('s45hd', 'floorh'),
 ('s45hd', 'cargoh'),
 ('s55hd', 'ht'),
 ('s55hd', 'floorh'),
 ('s55hd', 'cargoh'),
 ('s65hd', 'ht'),
 ('s65hd', 'floorh'),
 ('s65hd', 'cargoh'),
 ('kod', 'ht'),
 ('kod', 'floorh'),
 ('kod', 'cargoh'),
 ('npr', 'ht'),
 ('npr', 'floorh'),
 ('nqr', 'ht'),
 ('nqr', 'floorh'),
 ('nqr', 'cargoh'),
 ('nrr', 'ht'),
 ('nrr', 'floorh'),
 ('nrr', 'cargoh'),
 ('ftr', 'ht'),
 ('ftr', 'floorh'),
 ('ftr', 'cargoh'),
 ('hl6', 'ht'),
 ('hl6', 'floorh'),
 ('hl6', 'cargoh'),
 ('m2', 'ht'),
 ('m2', 'floorh'),
 ('m2', 'cargoh'),
 ('imv', 'ht'),
 ('imv', 'floorh'),
 ('imv', 'cargoh'),
 ('uhpk', 'ht'),
 ('uhpk', 'floorh'),
 ('uhpk', 'cargoh'),
 ('ent34', 'ht'),
 ('ent34', 'floorh'),
 ('ent34', 'cargoh'),
 ('ent1t', 'ht'),
 ('ent1t', 'floorh'),
 ('ent1t', 'cargoh');

UPDATE trailers SET deck_h_in = 20, interior_h_in = 48 WHERE id = 'uh48'; -- U-Haul 4×8 cargo (UV)
UPDATE trailers SET deck_h_in = 21, interior_h_in = 60 WHERE id = 'uh58'; -- U-Haul 5×8 cargo (AV)
UPDATE trailers SET deck_h_in = 22, interior_h_in = 62 WHERE id = 'uh510'; -- U-Haul 5×10 cargo (MV)
UPDATE trailers SET deck_h_in = 24, interior_h_in = 67 WHERE id = 'uh612'; -- U-Haul 6×12 cargo (RV)
UPDATE trailers SET deck_h_in = 20, interior_h_in = 17 WHERE id = 'uhu58'; -- U-Haul 5×8 utility
UPDATE trailers SET deck_h_in = 20, interior_h_in = 17 WHERE id = 'uhrt'; -- U-Haul 5×9 utility with ramp (RT)
UPDATE trailers SET deck_h_in = 22, interior_h_in = 17 WHERE id = 'uhro'; -- U-Haul 6×12 utility (RO)
UPDATE trailers SET deck_h_in = 22, interior_h_in = 24 WHERE id = 'uhho'; -- U-Haul 6×12 utility with ramp (HO)
UPDATE trailers SET deck_h_in = 24, interior_h_in = 0 WHERE id = 'uhat'; -- U-Haul auto transport (AT)
UPDATE trailers SET deck_h_in = 19, interior_h_in = 14 WHERE id = 'u58'; -- 5×8 utility, single axle
UPDATE trailers SET deck_h_in = 19, interior_h_in = 14 WHERE id = 'util'; -- 6×12 utility, single axle
UPDATE trailers SET deck_h_in = 19, interior_h_in = 14 WHERE id = 'u714'; -- 7×14 utility, tandem
UPDATE trailers SET deck_h_in = 22, interior_h_in = 24 WHERE id = 'u718'; -- 7×18 landscape, tandem 10K
UPDATE trailers SET deck_h_in = 30, interior_h_in = 24 WHERE id = 'd610'; -- 6×10 dump, tandem
UPDATE trailers SET deck_h_in = 34, interior_h_in = 24 WHERE id = 'd714'; -- 7×14 dump, tandem 14K
UPDATE trailers SET deck_h_in = 19, interior_h_in = 72 WHERE id = 'e610'; -- 6×10 enclosed, single axle
UPDATE trailers SET deck_h_in = 19, interior_h_in = 72 WHERE id = 'e612'; -- 6×12 enclosed, single axle
UPDATE trailers SET deck_h_in = 20, interior_h_in = 78 WHERE id = 'e714'; -- 7×14 enclosed, tandem
UPDATE trailers SET deck_h_in = 20, interior_h_in = 78 WHERE id = 'enc'; -- 7×16 enclosed cargo, tandem
UPDATE trailers SET deck_h_in = 23, interior_h_in = 84 WHERE id = 'e820'; -- 8.5×20 enclosed, tandem
UPDATE trailers SET deck_h_in = 23, interior_h_in = 84 WHERE id = 'e824'; -- 8.5×24 enclosed car hauler
UPDATE trailers SET deck_h_in = 24, interior_h_in = 90 WHERE id = 'e828'; -- 8.5×28 enclosed, tandem 14K
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'c16'; -- 16 ft car hauler, tandem
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'car'; -- 18 ft car hauler, tandem
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'c20'; -- 20 ft car hauler, tandem
UPDATE trailers SET deck_h_in = 26, interior_h_in = 0 WHERE id = 'c22t'; -- 22 ft tilt equipment, tandem 14K
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt16'; -- 16 ft travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt19'; -- 19 ft travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt22'; -- 22 ft travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt'; -- 24 ft travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt26'; -- 26 ft bunkhouse travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt30'; -- 30 ft travel trailer
UPDATE trailers SET deck_h_in = 30, interior_h_in = 78 WHERE id = 'tt33'; -- 33 ft travel trailer
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'b14'; -- 14 ft jon / utility boat
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'b18'; -- 18 ft fishing boat
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'boat'; -- 20 ft boat trailer
UPDATE trailers SET deck_h_in = 26, interior_h_in = 0 WHERE id = 'b22p'; -- 22 ft pontoon
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'b24w'; -- 24 ft wake boat, tandem
UPDATE trailers SET deck_h_in = 34, interior_h_in = 84 WHERE id = 'f26'; -- 26 ft fifth wheel
UPDATE trailers SET deck_h_in = 34, interior_h_in = 84 WHERE id = 'fw'; -- 30 ft fifth wheel
UPDATE trailers SET deck_h_in = 34, interior_h_in = 84 WHERE id = 'f35'; -- 35 ft fifth wheel
UPDATE trailers SET deck_h_in = 34, interior_h_in = 84 WHERE id = 'f40'; -- 40 ft toy hauler fifth wheel
UPDATE trailers SET deck_h_in = 36, interior_h_in = 0 WHERE id = 'g205'; -- 20+5 gooseneck flatbed
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr1'; -- 1-horse bumper pull (steel)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr2s'; -- 2-horse straight load bumper pull (steel, tack room)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr2a'; -- 2-horse slant bumper pull (aluminum)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr2d'; -- 2-horse slant bumper pull, dressing room
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr3a'; -- 3-horse slant bumper pull (Exiss Express class)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 90 WHERE id = 'hr3h'; -- 3-horse slant bumper pull, 7½ ft wide, dressing room
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr2g'; -- 2-horse slant gooseneck, dressing room
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr3g'; -- 3-horse slant gooseneck (Exiss Express GN class)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 84 WHERE id = 'hr4g'; -- 4-horse slant gooseneck (Exiss Express GN class)
UPDATE trailers SET deck_h_in = 18, interior_h_in = 90 WHERE id = 'hr4gh'; -- 4-horse slant gooseneck, 7½ ft wide, dressing room
UPDATE trailers SET deck_h_in = 18, interior_h_in = 90 WHERE id = 'hr6g'; -- 6-horse slant gooseneck
UPDATE trailers SET deck_h_in = 20, interior_h_in = 90 WHERE id = 'hr2lq'; -- 2-horse gooseneck, living quarters (8 ft short wall)
UPDATE trailers SET deck_h_in = 20, interior_h_in = 90 WHERE id = 'hr3lq'; -- 3-horse gooseneck, living quarters (12–15 ft)
UPDATE trailers SET deck_h_in = 20, interior_h_in = 90 WHERE id = 'hr4lq'; -- 4-horse gooseneck, living quarters (14–16 ft)
UPDATE trailers SET deck_h_in = 16, interior_h_in = 78 WHERE id = 'st16'; -- 16 ft stock trailer, bumper pull (steel)
UPDATE trailers SET deck_h_in = 16, interior_h_in = 78 WHERE id = 'st24'; -- 24 ft stock trailer, gooseneck (steel)
UPDATE trailers SET deck_h_in = 36, interior_h_in = 0 WHERE id = 'gn'; -- 25+5 gooseneck flatbed
UPDATE trailers SET deck_h_in = 22, interior_h_in = 0 WHERE id = 'uhth'; -- U-Haul 16 ft toy hauler (flatbed)
UPDATE trailers SET deck_h_in = 36, interior_h_in = 0 WHERE id = 'g325'; -- 32+5 gooseneck flatbed
UPDATE trailers SET deck_h_in = 18, interior_h_in = 78 WHERE id = 'g24l'; -- 24 ft livestock gooseneck
