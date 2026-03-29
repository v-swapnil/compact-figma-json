# Design Specification

## Style Tokens

### Colors
- `white`: #ffffff
- `c2`: #e9e9e9
- `c3`: #004b93
- `c4`: #79b2e1
- `c5`: #bdbdbd
- `c6`: #e5e5e5
- `c7`: #4f4b4b
- `c8`: #3a3838
- `c9`: #dedede
- `c10`: #fafafa
- `c11`: #1f5c96
- `c12`: #551400
- `c13`: #946a5e
- `c14`: #c8e0f3

### Fonts
- `f1`: Roboto Regular 24px
- `f2`: Roboto Regular 64px
- `f3`: Roboto Medium 24px

## Component Tree

- frame[BUTTONS] 2206×2069 @(-78,-2129) fill:white
  - undefined [grid]
    - rect 477×214 @(32,-1106) fill:c2
    - rect 477×214 @(32,-866) fill:c3
    - group[Icon] 203×586 @(1161,-1831)
      - rect 200×60 fill:c3 ×5
      - icon 200×60 @(1161,-1385) fill:c3
      - icon 200×60 @(1161,-1305) fill:c3
      - icon 53×56 @(1163,-1303) fill:white
      - text[BUTTON] 89×18 "BUTTON" fill:white font:f1 ×7
      - icon 20×16 fill:white ×6
      - icon 20×16 @(1180,-1282) fill:c3
      - text[ICON] 52×18 @(1166,-1826) "ICON" fill:#000000 font:f1
    - group[Secondary:hover] 203×510 @(1741,-841)
      - rect 200×60 fill:c4 stroke:c3 ×5
      - icon 200×60 @(1741,-391) fill:c4 stroke:c3
      - text[BUTTON] 89×18 "BUTTON" fill:white font:f1 ×6
      - text[:HOVER] 81×18 @(1746,-836) ":HOVER" fill:#000000 font:f1
    - group[Secondary] 432×606 @(1512,-841)
      - rect 200×60 stroke:c3 ×7
      - icon 200×60 @(1512,-391) stroke:c3
      - text[BUTTON] 89×18 "BUTTON" fill:c3 font:f1 ×8
      - text[SECONDARY] 136×18 @(1516,-836) "SECONDARY" fill:#000000 font:f1
    - group[Primary notat] 1298×508 @(531,-1841)
      - text[15px between icon and text. Centered.] 403×23 @(1423,-1765) "15px between icon and text. Centered." fill:#000000 font:f1
      - text[0px radius.] 113×23 @(538,-1761) "0px radius." fill:#000000 font:f1
      - text[20px radius.] 127×23 @(538,-1683) "20px radius." fill:#000000 font:f1
      - text[30px radius.] 127×23 @(538,-1597) "30px radius." fill:#000000 font:f1
      - text[20px 0px 20px 0px radius.] 274×23 @(532,-1523) "20px 0px 20px 0px radius." fill:#000000 font:f1
      - text[20px 20px 0px 0px radius.] 274×23 @(532,-1437) "20px 20px 0px 0px radius." fill:#000000 font:f1
      - text[Skew top-left and bottom-right by 15px.] 416×23 @(532,-1357) "Skew top-left and bottom-right by 15px." fill:#000000 font:f1
      - text[Minimum 20px padding.] 254×23 @(533,-1837) "Minimum 20px padding." fill:#000000 font:f1
    - group[Primary:hover] 515×1216 @(290,-1817)
      - rect 200×60 fill:c4 ×5
      - icon 200×60 @(290,-1375) fill:c4
      - text[BUTTON] 89×18 "BUTTON" fill:white font:f1 ×6
      - text[:HOVER] 81×18 @(292,-1812) ":HOVER" fill:#000000 font:f1
      - text[:HOVER] 81×18 @(724,-624) ":HOVER" fill:#000000 font:f1
      - text[PRIMARY] 100×17 @(487,-624) "PRIMARY" fill:#000000 font:f1
      - text[onClick:] 82×18 @(334,-1135) "onClick:" fill:#000000 font:f1
    - group[Primary] 1329×1584 @(32,-1823)
      - rect 200×60 stroke:#000000 ×3
      - rect 200×60 @(32,-497) fill:c3 stroke:#000000
      - rect 200×60 fill:c3 ×7
      - rect 200×60 @(39,-299) fill:c4
      - rect 200×60 @(38,-491) fill:white stroke:#000000
      - rect 200×60 @(39,-395) fill:white stroke:#000000
      - rect 200×60 @(1161,-803) fill:c5
      - rect 200×60 @(1161,-721) fill:c6
      - icon 200×60 @(54,-1375) fill:c3
      - rect 216×76 @(477,-592) fill:[object Object]
      - text[BUTTON] 89×18 "BUTTON" fill:white font:f1 ×9
      - text[BUTTON] 89×18 "BUTTON" fill:#000000 font:f1 ×3
      - text[BUTTON] 89×18 @(1216,-782) "BUTTON" fill:c7 font:f1
      - text[BUTTON] 89×18 @(1216,-700) "BUTTON" fill:c5 font:f1
      - text[BUTTON] 89×18 @(345,-1056) "BUTTON" fill:c8 font:f1
      - text[PRIMARY] 100×17 @(59,-1818) "PRIMARY" fill:#000000 font:f1
    - rect 253×118 @(21,-1019) stroke:[object Object]
    - rect 253×118 @(24,-1110) stroke:[object Object]
    - rect 253×118 @(24,-870) stroke:[object Object]
    - rect 253×118 @(24,-777) stroke:[object Object]
    - rect 253×118 @(257,-777) stroke:[object Object]
    - rect 253×118 @(257,-870) stroke:[object Object]
    - text[BUTTON] 97×27 "BUTTON" stroke:white font:f1 ×3
    - text[BUTTON] 98×28 "BUTTON" stroke:c11 font:f1 ×4
    - instance[icon / outlined / other / location / home] fill:white
      - bool[Union] stroke:white
        - icon stroke:c13
        - icon stroke:c13
    - text[Buttons] 213×46 @(4,-2028) "Buttons" fill:#000000 font:f2
    - text[#1] 22×17 @(-13,-1754) "#1" fill:#000000 font:f1
    - text[#2] 26×17 @(-13,-1672) "#2" fill:#000000 font:f1
    - text[#3] 25×18 @(-13,-1594) "#3" fill:#000000 font:f1
    - text[#4] 26×17 @(-13,-1506) "#4" fill:#000000 font:f1
    - text[#5] 26×17 @(-13,-1434) "#5" fill:#000000 font:f1
    - text[#6] 26×17 @(-13,-1354) "#6" fill:#000000 font:f1
    - text[#8] 26×18 @(-13,-1056) "#8" fill:#000000 font:f1
    - text[#9] 25×17 @(-12,-588) "#9" fill:#000000 font:f1
    - text[#12] 39×17 @(-25,-300) "#12" fill:#000000 font:f1
    - text[#13] 39×18 @(427,-582) "#13" fill:#000000 font:f1
    - text[#10] 39×18 @(-25,-494) "#10" fill:#000000 font:f1
    - text[#11] 35×17 @(-24,-398) "#11" fill:#000000 font:f1
    - text[#7] 26×17 @(-13,-1236) "#7" fill:#000000 font:f1
    - text[Neumorphic design] 205×23 @(533,-1072) "Neumorphic design" fill:#000000 font:f1
    - text[DISABLED] 106×18 @(1163,-836) "DISABLED" fill:#000000 font:f1
    - icon 208×88 @(50,-1267) fill:c14
    - text[BUTTON] 99×18 @(104,-1236) "BUTTON" fill:#000000 font:f3

## Stats

- originalNodes: 155
- compressedNodes: 87
- originalBytes: 66047
- compressedBytes: 18622
- compressionRatio: 72%
- estimatedTokens: 4656