"use strict";
/* Notenbild (rein). Das Notenbild als SVG aus Tonhöhen und Dauern (tonStufe, notenbild, notenbildPruefung).
   Gesetzt mit der freien Notenschrift Bravura (SMuFL, SIL Open Font License 1.1): Die Umrisse der gebrauchten Zeichen stehen unten als Pfade in NOTENSCHRIFT,
   erzeugt von docs/medien-quellen/notenschrift/glyphen.py (Herkunft und Lizenztext dort). Es werden keine Schriftdateien geladen.
   Enthält auf oberster Ebene: TONSTUFE, E4, DAUERN, NOTENSCHRIFT, tonStufe, notenbild, notenbildPruefung, kaestenPruefen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* notenschrift:anfang (erzeugt von docs/medien-quellen/notenschrift/glyphen.py, nicht von Hand ändern) */
/* Notenschrift Bravura 1.482 (SMuFL), © Steinberg Media Technologies GmbH, SIL Open Font License 1.1; Lizenztext: docs/medien-quellen/notenschrift/OFL.txt. */
const NOTENSCHRIFT={"quelle":"Bravura 1.482 (SMuFL), Steinberg Media Technologies GmbH, SIL Open Font License 1.1","einheit":250,"gravur":{"staffLineThickness":0.13,"stemThickness":0.12,"thinBarlineThickness":0.16,"thickBarlineThickness":0.5,"barlineSeparation":0.4,"legerLineThickness":0.16,"legerLineExtension":0.4,"tupletBracketThickness":0.16},"glyphen":{"gClef":{"d":"M376 415C374 427 376 428 382 434C398 449 419 470 438 491C522 583 572 702 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C233 498 164 437 112 373C43 287 0 194 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 792 497 728 419 650C403 634 379 611 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z","b":[0.0,-2.632,2.684,4.392],"w":2.684},"noteheadWhole":{"d":"M216 125C83 125 0 70 0 2C0 -65 57 -125 206 -125C370 -125 422 -68 422 2C422 73 309 125 216 125ZM111 63C122 98 159 103 190 103C259 103 314 29 314 -31C314 -38 313 -44 312 -50C307 -75 293 -92 268 -98C258 -101 247 -102 237 -102C228 -102 220 -101 211 -98C194 -93 178 -84 164 -72C156 -65 149 -58 143 -50C123 -27 108 7 108 39C108 47 109 55 111 63Z","b":[0.0,-0.5,1.688,0.5],"w":1.688},"noteheadHalf":{"d":"M97 -125C262 -125 295 9 295 42C295 93 254 125 196 125C47 125 0 10 0 -42C0 -95 42 -125 97 -125ZM173 -46C128 -76 97 -87 75 -87C54 -87 42 -76 35 -64C32 -58 29 -51 29 -44C29 -22 51 5 120 45C170 74 201 84 221 84C240 84 251 75 258 63C261 57 264 51 264 44C264 24 243 0 173 -46Z","b":[0.0,-0.5,1.18,0.5],"w":1.18,"a":{"stemUpSE":[1.18,0.168],"stemDownNW":[0.0,-0.168]}},"noteheadBlack":{"d":"M97 -125C186 -125 295 -43 295 42C295 93 255 125 198 125C88 125 0 44 0 -42C0 -94 43 -125 97 -125Z","b":[0.0,-0.5,1.18,0.5],"w":1.18,"a":{"stemUpSE":[1.18,0.168],"stemDownNW":[0.0,-0.168]}},"flag8thUp":{"d":"M238 -790C238 -790 264 -695 264 -617C264 -492 212 -374 149 -274C98 -195 56 -109 40 -13C37 3 29 9 19 9C8 9 0 6 0 -6V-245C66 -257 161 -393 197 -478C212 -512 221 -569 221 -628C221 -673 214 -720 197 -765C195 -771 194 -776 194 -780C194 -796 204 -805 210 -809C211 -810 213 -810 215 -810C222 -810 234 -804 238 -790Z","b":[0.0,-3.24,1.056,0.036],"w":1.056,"a":{"stemUpNW":[0.0,-0.04]}},"flag8thDown":{"d":"M240 760C254 718 261 668 261 623C261 564 236 480 221 446C184 362 134 281 0 236V1C0 -9 8 -14 16 -14C25 -14 38 -8 40 8C57 103 131 190 182 269C245 368 306 487 306 612C306 690 286 761 278 793C275 804 269 808 262 808C250 808 237 796 237 777C237 772 238 766 240 760Z","b":[0.0,-0.056,1.224,3.232],"w":1.224,"a":{"stemDownSW":[0.0,0.132]}},"flag16thUp":{"d":"M272 -796C276 -791 279 -734 279 -686V-664C279 -622 268 -581 250 -544C250 -541 249 -539 249 -535C249 -533 249 -531 250 -528C253 -522 275 -462 275 -401C275 -388 274 -377 272 -365C262 -297 236 -269 164 -191C110 -133 54 -117 37 -11C35 0 23 2 17 2C11 2 0 -1 0 -8V-396H5C67 -398 138 -400 207 -540C230 -588 239 -637 239 -689C239 -718 236 -748 231 -778C230 -782 230 -784 230 -787C230 -801 237 -809 244 -811C247 -812 249 -813 252 -813C259 -813 266 -809 272 -796ZM209 -459C193 -434 176 -414 155 -390C108 -336 62 -312 41 -230C40 -229 40 -228 40 -227C40 -223 46 -217 54 -217H62C123 -217 177 -273 210 -322C228 -348 237 -379 237 -411C237 -418 237 -424 236 -431C234 -439 234 -449 229 -457C228 -460 221 -463 216 -463C213 -463 211 -462 209 -459Z","b":[0.0,-3.252,1.116,0.008],"w":1.116,"a":{"stemUpNW":[0.0,-0.088]}},"flag16thDown":{"d":"M240 786C246 754 249 720 249 687C249 634 240 581 217 533C148 393 67 390 5 388H0V1C0 -4 7 -9 17 -9C24 -9 35 -7 37 4C61 158 258 201 282 358C284 369 285 381 285 394C285 455 263 515 260 521C259 523 259 525 259 528C259 532 260 534 260 537C282 583 291 637 291 691C291 725 287 759 281 790C276 813 269 812 257 812C245 811 237 803 240 786ZM226 456C231 456 238 453 239 449C244 442 244 432 246 424C247 417 247 410 247 404C247 371 238 341 220 315C187 266 123 210 62 210H54C46 210 40 215 40 220C40 221 40 222 41 223C62 305 118 328 165 383C186 406 203 426 219 452C221 455 223 456 226 456Z","b":[0.0,-0.036,1.164,3.248],"w":1.168,"a":{"stemDownSW":[0.0,0.128]}},"flag32ndUp":{"d":"M260 -673C258 -634 249 -596 234 -560C233 -558 233 -556 233 -553C233 -551 233 -549 234 -547C236 -540 257 -485 257 -428C257 -416 256 -405 254 -393C250 -370 244 -352 236 -335C245 -309 256 -268 256 -229C256 -219 256 -210 254 -201C243 -140 220 -113 153 -40C103 14 49 30 32 130C31 139 24 149 14 149C8 149 0 144 0 137V-423H5C63 -425 129 -427 193 -557C215 -601 224 -646 224 -694C224 -722 221 -750 216 -779C216 -782 215 -784 215 -786C215 -798 221 -807 228 -810C230 -811 232 -812 234 -812C240 -812 247 -807 254 -796C257 -790 261 -744 261 -701C261 -691 260 -682 260 -673ZM208 -181C219 -201 223 -216 223 -229C223 -237 221 -243 220 -250C218 -260 213 -277 208 -294C194 -276 176 -257 153 -232C104 -178 55 -161 39 -64C94 -64 153 -88 208 -181ZM219 -456C217 -464 217 -472 214 -479C213 -482 208 -485 203 -485C200 -485 197 -484 196 -481C181 -459 167 -442 150 -422L145 -417C102 -366 61 -344 39 -271C37 -264 42 -255 51 -255C114 -255 165 -306 196 -352C212 -376 221 -403 221 -432C221 -440 220 -448 219 -456Z","b":[0.0,-3.248,1.044,0.596],"w":1.048,"a":{"stemUpNW":[0.0,0.376]}},"flag32ndDown":{"d":"M273 676C273 726 256 789 252 796C245 808 238 812 231 812C229 812 227 812 225 811C218 808 211 798 211 785C211 783 212 781 212 778C220 733 232 702 232 668C232 640 224 611 201 570C125 434 61 432 0 430V-159C0 -168 6 -172 14 -172C24 -172 32 -161 33 -152C50 -48 107 -32 159 25C229 101 253 129 264 193C266 202 266 212 266 222C266 265 253 309 244 336C254 354 260 374 264 398C266 411 267 424 267 437C267 489 251 532 247 542C247 545 244 548 244 551C244 553 245 555 247 558L251 565C264 590 269 601 273 665ZM39 268C60 348 106 370 151 423C171 446 187 465 203 490C205 493 208 494 211 494C216 494 222 491 223 488C226 481 226 473 228 465C229 457 230 448 230 440C230 410 220 381 203 356C172 308 119 255 57 255H52C43 255 39 263 39 268ZM229 243C230 236 232 230 232 222C232 209 228 193 216 172C159 76 98 50 41 50C39 51 39 52 39 53C56 157 107 173 159 230C183 256 201 276 215 294C221 275 226 254 229 243Z","b":[0.0,-0.688,1.092,3.248],"w":1.096,"a":{"stemDownSW":[0.0,-0.448]}},"accidentalFlat":{"d":"M12 -170C15 -174 18 -175 21 -175C24 -175 27 -173 27 -173C57 -156 81 -129 106 -112C195 -50 226 11 226 57C226 114 182 150 136 153C129 153 122 152 115 150C104 147 92 143 81 136C75 131 64 122 59 122C57 122 56 122 54 123C47 126 43 133 43 140C44 162 50 402 50 422C50 433 41 439 31 439C17 439 1 429 0 411C0 411 4 -160 12 -170ZM47 -81C47 -81 44 -21 44 19C44 35 45 47 46 51C50 63 76 85 90 93C99 98 108 100 116 100C126 100 135 96 141 89C151 78 157 61 157 42C157 24 152 3 140 -18C127 -42 98 -74 68 -93C64 -95 61 -96 58 -96C49 -96 47 -86 47 -81Z","b":[0.0,-0.7,0.904,1.756],"w":0.904},"accidentalNatural":{"d":"M141 181C139 181 138 180 137 180C137 180 73 157 47 157C41 157 37 158 37 162V329C37 336 31 341 25 341H12C5 341 0 336 0 329V-186C0 -192 3 -195 8 -195C9 -195 11 -194 12 -194C12 -194 14 -194 15 -193C29 -187 85 -163 114 -163C124 -163 131 -166 131 -174V-323C131 -330 136 -335 143 -335H156C162 -335 168 -330 168 -323V179C168 184 164 187 160 187C159 187 157 187 156 186ZM37 39C37 53 98 79 122 79C128 79 131 78 131 74V-29C131 -47 74 -70 49 -70C42 -70 37 -68 37 -64Z","b":[0.0,-1.34,0.672,1.364],"w":0.672},"accidentalSharp":{"d":"M237 118C244 121 249 129 249 135V206C249 211 246 214 242 214C240 214 239 214 237 213C237 213 217 205 212 204C205 204 198 209 198 217V339C198 345 192 350 184 350C174 350 168 345 168 339V209C167 199 164 186 155 180C143 173 109 159 92 155C83 155 80 167 80 175V295C80 301 73 306 66 306C56 306 50 301 50 295V160C50 146 44 136 38 133C32 130 12 122 12 122C5 120 0 112 0 106V35C0 29 3 26 8 26C9 26 11 27 12 27C12 27 27 33 34 37C35 37 36 38 37 38C44 38 50 28 50 20V-79C50 -90 45 -99 39 -102C33 -104 12 -113 12 -113C5 -115 0 -123 0 -129V-200C0 -206 3 -209 8 -209C9 -209 11 -208 12 -208C12 -208 26 -202 35 -199C36 -198 37 -198 38 -198C45 -198 50 -209 50 -214V-337C50 -343 56 -348 63 -348C73 -348 80 -343 80 -337V-198C80 -185 85 -178 90 -176L151 -151C152 -151 154 -150 155 -150C163 -150 168 -162 168 -168V-293C168 -299 174 -304 181 -304C192 -304 198 -299 198 -293V-151C198 -143 202 -131 209 -128C216 -125 237 -117 237 -117C244 -114 249 -106 249 -100V-29C249 -24 246 -21 242 -21C240 -21 239 -21 237 -22L211 -32C205 -32 198 -26 198 -14V79C198 86 203 105 211 108ZM168 -45C162 -65 115 -85 92 -85C86 -85 81 -83 80 -80C78 -76 77 -54 77 -30C77 1 78 36 80 44C82 61 128 82 153 82C160 82 166 80 168 76C170 71 172 46 172 19C172 -8 170 -36 168 -45Z","b":[0.0,-1.392,0.996,1.4],"w":0.996},"augmentationDot":{"d":"M100 0C100 28 78 50 50 50C22 50 0 28 0 0C0 -28 22 -50 50 -50C78 -50 100 -28 100 0Z","b":[0.0,-0.2,0.4,0.2],"w":0.4},"restWhole":{"d":"M282 -109V-17C282 -2 270 9 256 9H26C11 9 0 -2 0 -17V-109C0 -123 11 -135 26 -135H256C270 -135 282 -123 282 -109Z","b":[0.0,-0.54,1.128,0.036],"w":1.132},"restHalf":{"d":"M282 24V116C282 131 270 142 256 142H26C11 142 0 131 0 116V24C0 10 11 -2 26 -2H256C270 -2 282 10 282 24Z","b":[0.0,-0.008,1.128,0.568],"w":1.132},"restQuarter":{"d":"M78 -38C94 -58 108 -77 121 -98C123 -102 127 -110 127 -112C127 -113 127 -115 126 -116C124 -120 120 -121 115 -121C111 -121 103 -119 99 -118C94 -118 88 -115 83 -115C40 -115 1 -158 1 -211C1 -261 44 -310 117 -366C125 -372 135 -375 143 -375C150 -375 157 -373 158 -369C159 -366 160 -364 160 -362C160 -353 152 -345 144 -338C131 -338 120 -311 118 -302C115 -294 114 -285 114 -276C114 -245 129 -210 161 -204C166 -203 171 -203 177 -203C206 -203 239 -214 255 -220C256 -220 257 -221 258 -221C261 -222 263 -222 265 -222C268 -222 270 -221 270 -218C270 -206 244 -173 233 -161C195 -115 164 -78 164 -22C164 -18 165 -13 165 -9C169 49 205 97 231 138C234 143 235 148 235 153C235 163 231 172 231 172C231 172 83 348 66 365C61 370 54 373 48 373C38 373 28 366 28 352C28 347 29 342 32 336C36 325 93 274 93 202C93 165 78 122 33 75C23 65 19 54 19 46C19 32 29 22 29 22Z","b":[0.004,-1.5,1.08,1.492],"w":1.08},"rest8th":{"d":"M134 107C134 144 104 174 67 174C30 174 0 144 0 107C0 86 12 68 27 56C36 50 45 45 55 43C63 41 72 39 81 39C95 39 109 42 120 46C134 50 143 54 156 61C158 62 160 62 161 62C165 62 166 58 166 53C166 50 166 46 165 42C162 27 90 -172 72 -238C72 -250 95 -251 101 -251C112 -251 126 -249 136 -241C139 -239 237 112 237 112C241 130 246 146 247 151C247 161 237 166 235 167C233 167 230 167 224 163C217 157 167 97 134 97Z","b":[0.0,-1.004,0.988,0.696],"w":1.0},"rest16th":{"d":"M208 111C208 149 178 179 140 179C103 179 72 149 72 111C72 91 84 72 100 60C108 54 118 49 128 46C135 44 143 43 152 43C166 43 182 46 194 50C208 54 217 58 230 65C233 66 235 67 237 67C240 67 242 65 242 60C242 57 241 52 239 45C237 37 193 -101 184 -120C176 -139 149 -151 135 -151C136 -147 136 -144 136 -141C136 -103 105 -73 68 -73C30 -73 0 -103 0 -141C0 -161 12 -180 28 -192C36 -198 45 -203 55 -206C63 -208 71 -209 80 -209C94 -209 110 -206 122 -202C136 -198 142 -195 155 -188C157 -188 159 -190 159 -193C159 -194 158 -195 158 -196L63 -479C63 -480 62 -481 62 -482C62 -490 71 -500 93 -500C122 -500 127 -488 131 -477L247 -96C273 -11 292 56 292 56C292 56 317 144 319 157C319 159 320 160 320 161C320 167 312 171 310 172C305 172 302 170 299 168C292 162 242 102 208 101Z","b":[0.0,-2.0,1.28,0.716],"w":1.28},"rest32nd":{"d":"M353 419C348 419 345 417 342 415C335 410 285 349 251 349V358C251 396 221 426 183 426C146 426 115 396 115 358C115 338 127 320 143 308C151 301 161 297 171 294C179 292 187 290 197 290C211 290 226 293 238 297C252 302 260 305 273 312C274 313 276 313 277 313C284 313 288 303 288 297C288 296 287 294 287 293L248 133C243 117 210 97 194 97C195 100 195 103 195 106C195 144 164 174 127 174C89 174 59 144 59 106C59 86 71 68 87 56C95 49 104 45 114 42C122 40 131 38 141 38C155 38 170 41 181 45C195 50 203 53 216 60C217 61 218 61 219 61C224 61 226 53 226 48L186 -116C181 -137 150 -150 135 -151C136 -147 136 -144 136 -141C136 -103 106 -73 68 -73C31 -73 0 -103 0 -141C0 -161 12 -180 28 -192C36 -198 46 -203 56 -206C63 -208 71 -209 80 -209C94 -209 110 -206 122 -202C136 -198 145 -194 158 -187C159 -186 160 -186 161 -186C164 -186 167 -189 167 -192C167 -196 98 -471 96 -478C95 -480 95 -482 95 -484C95 -492 101 -500 122 -500C154 -500 157 -490 161 -479C164 -467 336 303 336 303C336 303 360 392 362 404C362 406 363 407 363 408C363 417 355 419 353 419Z","b":[0.0,-2.0,1.452,1.704],"w":1.452},"articStaccatoAbove":{"d":"M84 42C84 65 65 84 42 84C19 84 0 65 0 42C0 19 19 0 42 0C65 0 84 19 84 42Z","b":[0.0,0.0,0.336,0.336],"w":0.336},"articStaccatoBelow":{"d":"M84 -42C84 -19 65 0 42 0C19 0 0 -19 0 -42C0 -65 19 -84 42 -84C65 -84 84 -65 84 -42Z","b":[0.0,-0.336,0.336,0.0],"w":0.336},"tuplet3":{"d":"M122 207C109 207 102 201 102 192C102 183 109 177 122 177H132C169 177 187 155 187 123C187 79 156 18 95 18C75 18 59 26 59 36C59 42 64 44 72 48C83 53 97 65 97 91C97 115 80 127 59 127C31 127 10 102 10 69C10 29 42 -8 113 -8C198 -8 268 43 268 122C268 147 255 171 229 184C222 187 218 188 218 193C218 196 222 198 230 202C272 219 306 251 306 291C306 343 256 375 195 375C132 375 80 342 78 288V286C78 261 94 245 116 245C141 245 161 265 161 292C161 303 157 311 152 317C145 323 140 327 140 330C140 337 152 344 173 344C212 344 225 320 225 298C225 245 191 207 133 207Z","b":[0.04,-0.032,1.224,1.5],"w":1.184},"timeSig0":{"d":"M450 0C450 139 354 251 235 251C116 251 20 139 20 0C20 -138 116 -250 235 -250C354 -250 450 -138 450 0ZM235 220C276 220 310 125 310 7C310 -110 276 -205 235 -205C193 -205 160 -110 160 7C160 125 193 220 235 220Z","b":[0.08,-1.0,1.8,1.004],"w":1.88},"timeSig1":{"d":"M24 13C24 13 20 7 20 0C20 -5 23 -11 31 -14C35 -15 39 -16 40 -16C50 -16 54 -7 54 -7C54 -7 97 62 108 81C112 88 116 91 118 91C122 91 124 83 124 77V-181C124 -204 101 -219 80 -219C73 -219 63 -222 63 -234C63 -245 72 -250 85 -250H298C314 -250 314 -234 314 -234C314 -234 314 -219 299 -219C285 -219 267 -201 267 -184V228C267 244 261 250 247 251C233 251 208 247 195 247C176 247 158 248 143 250C141 250 139 251 138 251C128 251 124 241 120 232Z","b":[0.08,-1.0,1.256,1.004],"w":1.336},"timeSig2":{"d":"M421 -91C421 -79 416 -77 409 -77C401 -77 398 -81 396 -87C396 -88 395 -89 395 -90C385 -114 377 -133 356 -133C351 -133 346 -132 339 -130C326 -125 319 -124 309 -119C289 -111 242 -95 201 -95C188 -95 175 -97 164 -101C186 -65 271 -35 293 -29C308 -25 350 -17 383 10C407 29 426 58 426 102C426 149 406 183 380 205C329 248 251 254 229 254C202 254 168 253 142 247C107 240 72 219 48 191C31 170 20 145 20 118C20 104 23 90 29 75C44 44 75 20 111 20C172 20 181 83 181 108C181 168 112 171 112 191C114 205 132 229 191 229C280 229 281 162 281 133C281 95 269 60 247 31C211 -17 183 -41 134 -71C79 -106 40 -155 23 -218C23 -220 22 -222 22 -224C22 -235 29 -248 40 -255C43 -257 46 -257 48 -257C70 -257 82 -196 141 -196C181 -196 196 -250 285 -250C328 -250 405 -246 421 -91Z","b":[0.08,-1.028,1.704,1.016],"w":1.784},"timeSig3":{"d":"M213 248C208 248 203 249 198 249C112 249 26 192 26 139C26 106 45 62 107 58H112C156 58 178 90 178 123V131C175 168 150 170 145 172C140 174 125 172 125 186V190C127 207 158 215 167 215C252 215 260 162 260 138V131C260 57 201 28 138 25C128 24 114 19 114 8C114 -4 131 -4 139 -4C254 -4 263 -82 263 -95C263 -201 209 -213 187 -213C183 -213 179 -212 178 -212C170 -211 151 -211 150 -196V-191C150 -169 172 -154 173 -125C173 -115 172 -104 168 -94C157 -69 128 -53 101 -53C97 -53 94 -53 90 -54C73 -57 54 -67 42 -80C25 -95 20 -119 20 -141C22 -219 93 -249 191 -251H200C299 -251 401 -200 401 -112V-105C400 -91 398 -77 392 -64C388 -54 381 -44 373 -35C367 -27 359 -20 349 -14L328 -2L295 7C290 8 287 8 285 12C284 14 284 15 284 17C284 21 285 25 288 26C299 29 310 30 319 35C334 42 347 49 358 62C374 80 380 103 380 126C380 218 255 245 213 248Z","b":[0.08,-1.004,1.604,0.996],"w":1.684},"timeSig4":{"d":"M362 -74V140C362 148 361 157 350 157C341 157 336 155 330 148L235 33C231 28 226 22 226 10V-74H91C171 -6 331 221 334 232C334 234 335 235 335 237C335 245 328 251 320 251C311 251 270 249 252 249C234 249 189 251 181 251C172 251 158 248 158 232C158 108 60 -31 30 -73L24 -81C24 -82 23 -83 23 -84C21 -88 20 -92 20 -95C20 -105 28 -112 40 -112H226V-175C226 -202 204 -210 186 -210C170 -210 163 -219 163 -229C163 -239 167 -250 182 -250H395C405 -250 415 -243 415 -229C415 -215 403 -209 393 -209C383 -209 362 -203 362 -171V-112H435C445 -112 450 -105 450 -93C450 -81 446 -74 435 -74Z","b":[0.08,-1.0,1.8,1.004],"w":1.88},"timeSig5":{"d":"M76 59C76 59 80 115 81 124C82 132 87 137 96 137H100C110 135 157 128 198 128C337 128 342 208 342 224C342 237 339 245 328 245C315 245 237 236 205 236C173 236 87 244 70 246C52 246 47 237 46 229L35 7V5C35 -8 45 -10 55 -10C65 -10 66 -1 77 10C87 20 111 43 145 43C179 43 248 24 248 -87C248 -197 189 -211 163 -211C155 -211 147 -211 140 -208C135 -205 129 -201 128 -194C128 -187 135 -183 140 -180C163 -166 178 -141 178 -113C178 -69 143 -35 100 -35C46 -35 24 -74 21 -109C20 -115 20 -121 20 -127C20 -210 74 -251 197 -251C317 -251 383 -177 383 -87C383 4 309 78 218 78C160 78 117 68 85 49C83 48 81 48 80 48C76 48 76 52 76 55Z","b":[0.08,-1.004,1.532,0.984],"w":1.612},"timeSig6":{"d":"M260 100C272 88 289 83 305 83C313 83 322 85 330 87C361 95 385 127 385 159C385 163 385 166 384 170C379 203 351 227 321 238C297 248 268 251 242 251C166 250 95 213 59 145C37 103 20 50 20 3V-1C21 -47 29 -99 51 -139C72 -177 106 -218 145 -235C170 -246 200 -249 225 -249C270 -249 320 -242 356 -213C391 -185 414 -140 414 -95C414 -39 384 -5 352 19C325 39 294 50 263 50C231 50 198 38 172 15C170 13 168 13 166 13C160 13 157 21 157 37C160 222 219 227 240 227C260 227 273 222 273 212C273 198 254 186 248 174C243 165 241 155 241 145C241 130 246 115 256 104C257 102 259 101 260 100ZM222 2C254 2 281 -48 281 -110C281 -172 254 -222 222 -222C190 -222 164 -172 164 -110C164 -48 190 2 222 2Z","b":[0.08,-0.996,1.656,1.004],"w":1.736},"timeSig7":{"d":"M421 204C421 231 421 244 404 244C403 244 387 240 383 233C376 221 362 164 337 164C312 164 265 249 182 249C124 249 109 226 95 213C81 200 75 196 68 195C60 195 47 209 42 219C40 223 35 226 30 226C25 226 20 223 20 214V49C20 49 21 33 31 33C39 33 42 42 46 53C56 78 69 136 114 136C154 136 202 61 260 61C288 61 302 76 310 82C313 84 317 86 319 86C323 86 325 83 326 77C326 49 249 -7 189 -78C151 -122 120 -180 120 -219C120 -240 120 -250 139 -250C157 -250 179 -241 204 -241C229 -241 276 -250 286 -250C296 -250 302 -242 302 -213C302 -46 421 97 421 200Z","b":[0.08,-1.0,1.684,0.996],"w":1.764},"timeSig8":{"d":"M334 36C370 59 394 92 394 142C394 244 247 259 220 259C104 259 25 206 25 122C25 53 64 16 112 -11C60 -36 20 -69 20 -132C20 -219 110 -259 209 -259C309 -259 416 -216 416 -81C416 -21 381 12 334 36ZM282 59C202 87 117 104 117 167C117 209 174 230 218 230C250 230 335 214 335 144C335 104 315 78 282 59ZM205 -226C138 -226 77 -192 77 -127C77 -87 112 -50 156 -33C229 -65 303 -86 303 -152C303 -192 272 -226 205 -226Z","b":[0.08,-1.036,1.664,1.036],"w":1.744},"timeSig9":{"d":"M174 -98C162 -86 145 -81 129 -81C121 -81 112 -83 104 -85C73 -93 49 -125 49 -157C49 -161 49 -164 50 -168C55 -201 83 -225 113 -236C137 -246 166 -249 192 -249C268 -248 339 -211 375 -143C397 -101 414 -48 414 -1V3C413 49 405 101 383 141C362 179 328 220 289 237C264 248 234 251 209 251C164 251 114 244 78 215C43 187 20 142 20 97C20 41 50 7 82 -17C109 -37 140 -48 171 -48C203 -48 236 -36 262 -13C264 -11 266 -11 268 -11C274 -11 277 -19 277 -35C274 -220 215 -225 194 -225C174 -225 161 -220 161 -210C161 -196 180 -184 186 -172C191 -163 193 -153 193 -143C193 -128 188 -113 178 -102C177 -100 175 -99 174 -98ZM212 0C180 0 153 50 153 112C153 174 180 224 212 224C244 224 270 174 270 112C270 50 244 0 212 0Z","b":[0.08,-0.996,1.656,1.004],"w":1.736}}};
/* notenschrift:ende */

/* ---------- Notenbild (rein, in Node testbar) ---------- */
/* Ton → Stufe auf dem Fünfliniensystem: e4 (untere Linie) ist 0, jede Linie und jeder Zwischenraum zählt eine Stufe.
   Erlaubt sind a3 (Stufe -4, zweite Hilfslinie unter dem System) bis e6 (Stufe 14, dritte Hilfslinie darüber); die Melodien des Katalogs liegen zwischen c4 und c6. */
const TONSTUFE={c:0,d:1,e:2,f:3,g:4,a:5,b:6};
const E4=4*7+TONSTUFE.e,STUFE_MIN=-4,STUFE_MAX=14;
/* Dauern in Achteln: Ganze 8, Halbe 4, Viertel 2, Achtel 1, Sechzehntel .5, Zweiunddreißigstel .25, mit Punkt 6, 3, 1.5, .75, dazu Triolen (4/3, 2/3, 1/3 = drei Noten im Platz von zweien) */
const DAUERN=[0.25,0.5,0.75,1,1.5,2,3,4,6,8,1/3,2/3,4/3];
const dauerGueltig=d=>typeof d==='number'&&DAUERN.some(x=>Math.abs(x-d)<1e-6);
function tonStufe(ton){
  const m=typeof ton==='string'?ton.match(/^([a-g])([#b]?)(\d)$/):null;
  if(!m)throw new Error('Ungültiger Ton: '+ton);
  const stufe=+m[3]*7+TONSTUFE[m[1]]-E4;
  if(stufe<STUFE_MIN||stufe>STUFE_MAX)throw new Error('Ton außerhalb von a3 bis e6: '+ton);
  return{stufe,vorzeichen:m[2]}}

/* Einheit des Satzes: SP = Abstand zweier Notenlinien in SVG-Einheiten (SMuFL: alle Maße der Schrift sind in Linienabständen). Die Höhe des Bilds bleibt 40,
   die unterste Linie liegt bei y=26. Alle Längen unten sind in Linienabständen, erst beim Zeichnen mal SP. */
const SP=3,NY0=26;
const SATZ={
  rand:.6,                // Notenlinien beginnen so weit vom Bildrand
  schluesselX:.75,        // Schlüssel: Abstand vom Zeilenanfang
  nachSchluessel:.9,nachTonart:.8,nachTakt:1.8,vorNoten:1.2,
  vorzGap:.2,             // Lücke zwischen Vorzeichen und Kopf
  mindest:.65,            // kleinster Abstand zwischen den Kästen zweier Noten
  taktSeite:.85,          // Mindestabstand eines Taktstrichs zur Note davor und danach
  punktGap:.35,
  nachNote:1.0,           // Luft nach der letzten Note
  stiel:3.5,              // Stiellänge
  tonart:.22              // Abstand zwischen Vorzeichen der Vorzeichnung
};
/* Platz, den eine Note nach ihrem Wert braucht (Abstand der Kopfanfänge): wächst mit dem Logarithmus der Dauer */
const platz=d=>1.7+.8*Math.log2(Math.max(d,.25)/.25);
/* Vorzeichnung: Stufen der Vorzeichen im Violinschlüssel (e4 = 0) in der Reihenfolge der Quintenfolge */
const KREUZ_STUFEN=[8,5,9,6,3,7,4],BE_STUFEN=[4,7,3,6,2,5,1];
const KREUZ_BUCHST=['f','c','g','d','a','e','b'],BE_BUCHST=['b','e','a','d','g','c','f'];
const KOPFARTEN={8:['noteheadWhole',false,0],6:['noteheadHalf',true,1],4:['noteheadHalf',true,0],3:['noteheadBlack',true,1],2:['noteheadBlack',true,0]};
/* Eigenschaften einer Dauer: Kopf, Stiel, Fähnchen, Punkte, Triole */
function dauerArt(d){
  const f=(kopf,stiel,faehn,punkte,triole)=>({kopf,stiel,faehn,punkte,triole:!!triole});
  const t=x=>Math.abs(d-x)<1e-6;
  if(t(8))return f('noteheadWhole',false,0,0);if(t(6))return f('noteheadHalf',true,0,1);if(t(4))return f('noteheadHalf',true,0,0);
  if(t(3))return f('noteheadBlack',true,0,1);if(t(2))return f('noteheadBlack',true,0,0);
  if(t(1.5))return f('noteheadBlack',true,1,1);if(t(1))return f('noteheadBlack',true,1,0);
  if(t(.75))return f('noteheadBlack',true,2,1);if(t(.5))return f('noteheadBlack',true,2,0);if(t(.25))return f('noteheadBlack',true,3,0);
  if(t(4/3))return f('noteheadBlack',true,0,0,true);if(t(2/3))return f('noteheadBlack',true,1,0,true);return f('noteheadBlack',true,2,0,true)}
const PAUSEN={8:'restWhole',6:'restHalf',4:'restHalf',3:'restQuarter',2:'restQuarter',1.5:'rest8th',1:'rest8th',.75:'rest16th',.5:'rest16th',.25:'rest32nd'};
const pauseName=d=>{const t=[8,6,4,3,2,1.5,1,.75,.5,.25].find(x=>Math.abs(x-d)<1e-6);return t?PAUSEN[t]:Math.abs(d-4/3)<1e-6?'restQuarter':Math.abs(d-2/3)<1e-6?'rest8th':'rest16th'};

const G=n=>NOTENSCHRIFT.glyphen[n];
const GW=n=>G(n).w,GB=n=>G(n).b;
const rd=x=>Math.round(x*100)/100;

/* Der Satz: berechnet alle Zeichen mit ihren Kästen (Einheit Linienabstand), ohne SVG. Rückgabe {breite (in SVG-Einheiten), zeichen:[{art,i,x0,x1,y0,y1,...}], noten:[...]}. */
function notensatz(noten,takt,opt){
  if(!Array.isArray(noten)||!noten.every(Array.isArray))throw new Error('Ungültige Noten');
  const t=typeof takt==='string'?takt.match(/^(\d{1,2})\/(\d{1,2})$/):null;
  if(!t)throw new Error('Ungültiger Takt: '+takt);
  const zaehler=+t[1],nenner=+t[2],o=opt&&typeof opt==='object'?opt:{},riss=o.riss&&typeof o.riss==='object'?o.riss:{};
  const mitTakt=o.taktangabe!==false,mitSchl=!!o.schluessel,tonart=Number.isInteger(o.tonart)?Math.max(-7,Math.min(7,o.tonart)):0;
  const taktLaenge=zaehler*8/nenner,gravur=NOTENSCHRIFT.gravur;
  /* Noten prüfen und auswerten */
  const N=noten.map((n,i)=>{
    const d=n[1],flags=typeof n[2]==='string'?n[2]:'',pause=n[0]==='r';
    if(!dauerGueltig(d))throw new Error('Ungültige Dauer: '+d);
    const e={i,d,pause,bindung:flags.includes('b'),staccato:flags.includes('s'),art:dauerArt(d)};
    if(pause){e.name=Math.abs(d-taktLaenge)<1e-6?'restWhole':pauseName(d);return e}  // eine Pause über den ganzen Takt ist immer die Ganzpause
    const ts=tonStufe(n[0]);e.stufe=ts.stufe;e.buchst=n[0][0];e.oktave=+n[0][n[0].length-1];e.alter=ts.vorzeichen==='#'?1:ts.vorzeichen==='b'?-1:0;
    e.richtung=e.stufe>=4?-1:1; // ab der Mittellinie abwärts
    return e});
  /* Vorzeichen: nach den Regeln des Satzes (Vorzeichnung, im Takt gültig bis zum Taktstrich, nur in derselben Oktave) */
  const aufgeloest={};(tonart>0?KREUZ_BUCHST.slice(0,tonart):tonart<0?BE_BUCHST.slice(0,-tonart):[]).forEach(b=>{aufgeloest[b]=tonart>0?1:-1});
  let imTakt={},pos=0,taktNr=0;
  N.forEach(e=>{
    e.taktNr=taktNr;e.taktOn=pos-taktLaenge*taktNr;
    const vor=N[e.i-1],fortsetzung=(vor&&vor.bindung&&!vor.pause&&!e.pause&&vor.stufe===e.stufe&&vor.alter===e.alter)||(e.i===0&&o.vorBindung&&!e.pause); // gebundene Fortsetzung: kein neues Vorzeichen
    if(!e.pause&&!fortsetzung){
      const schluessel=e.buchst+e.oktave,bisher=imTakt[schluessel]!==undefined?imTakt[schluessel]:(aufgeloest[e.buchst]||0);
      if(bisher!==e.alter){e.vorzeichen=e.alter===1?'accidentalSharp':e.alter===-1?'accidentalFlat':'accidentalNatural';imTakt[schluessel]=e.alter}}
    pos+=e.d;
    if(Math.abs(pos-taktLaenge*(taktNr+1))<1e-6){e.taktende=true;taktNr++;imTakt={}}});
  /* Balkengruppen: Achtel und kürzere, die innerhalb einer Zählzeit aufeinanderfolgen (Viertel im 4/4, 3/4, 2/4, Halbe im 2/2, punktierte Viertel bei 6/8, 3/8, 12/8), werden mit Balken verbunden;
     Pausen und längere Noten unterbrechen, Triolen bilden ihre Dreiergruppe für sich, eine einzelne Note behält ihr Fähnchen. Gemeinsame Halsrichtung: nach dem Kopf, der am weitesten von der Mittellinie liegt. */
  const zaehlzeit=nenner===2?4:nenner===8?(zaehler%3===0?3:2):2;
  const triGruppen=[],triVon=new Map();
  {let lauf=[];const abschliessen=()=>{for(let k=0;k+2<lauf.length;k+=3){const g=lauf.slice(k,k+3);triGruppen.push(g);g.forEach(e=>triVon.set(e,g))}lauf=[]};
   N.forEach(e=>{if(e.art.triole&&!e.pause)lauf.push(e);else abschliessen()});abschliessen()}
  const gruppen=[];
  {let akt=null;const zuEnde=()=>{if(akt&&akt.length>1)gruppen.push(akt);akt=null};
   const gleich=(a,b)=>a.taktNr===b.taktNr&&Math.floor((a.taktOn+1e-6)/zaehlzeit)===Math.floor((b.taktOn+1e-6)/zaehlzeit)&&triVon.get(a)===triVon.get(b);
   N.forEach(e=>{
     const balkbar=!e.pause&&e.art.faehn>0&&e.art.stiel;
     if(balkbar&&akt&&akt[akt.length-1].i===e.i-1&&gleich(akt[akt.length-1],e))akt.push(e);
     else{zuEnde();if(balkbar)akt=[e]}});zuEnde()}
  gruppen.forEach(g=>{
    const fern=g.reduce((m,e)=>Math.abs(e.stufe-4)>Math.abs(m.stufe-4)?e:m,g[0]);
    g.dir=fern.stufe>=4?-1:1;g.nb=Math.max(...g.map(e=>e.art.faehn));
    g.forEach(e=>{e.gruppe=g;e.richtung=g.dir})});
  N.forEach(e=>{e.fahne=e.pause||e.gruppe?0:e.art.faehn});
  const z=[]; // Zeichen mit Kästen
  const kasten=(art,i,x0,x1,y0,y1,extra)=>{const k={art,i,x0,x1,y0,y1,...extra};z.push(k);return k};
  const y=s=>NY0/SP-s/2;                       // Stufe → y in Linienabständen (y nach unten)
  /* Zeilenanfang */
  let x=SATZ.rand;const kopf=[];
  const anfang={};
  if(mitSchl){const b=GB('gClef');x+=SATZ.schluesselX;anfang.schluessel=x;kasten('schluessel',-1,x+b[0],x+b[2],y(2)-b[3],y(2)-b[1]);x+=GW('gClef')+SATZ.nachSchluessel}
  else x+=.3;
  let letzterAbstand=SATZ.nachSchluessel;
  if(tonart){
    const stufen=tonart>0?KREUZ_STUFEN:BE_STUFEN,glyph=tonart>0?'accidentalSharp':'accidentalFlat';anfang.tonart=[];
    for(let k=0;k<Math.abs(tonart);k++){const b=GB(glyph);anfang.tonart.push({x,stufe:stufen[k]});kasten('tonart',-1,x+b[0],x+b[2],y(stufen[k])-b[3],y(stufen[k])-b[1]);x+=GW(glyph)+SATZ.tonart}
    x+=SATZ.nachTonart-SATZ.tonart;letzterAbstand=SATZ.nachTonart}
  if(mitTakt){
    const zi=String(zaehler).split(''),ni=String(nenner).split(''),br=a=>a.reduce((s,c)=>s+GW('timeSig'+c),0),w=Math.max(br(zi),br(ni));
    const reihe=(a,stufe)=>{let xx=x+(w-br(a))/2;const teile=[];a.forEach(c=>{const b=GB('timeSig'+c);teile.push({c,x:xx,y:y(stufe)});kasten('taktangabe',-1,xx+b[0],xx+b[2],y(stufe)-b[3],y(stufe)-b[1]);xx+=GW('timeSig'+c)});return teile};
    anfang.takt=[reihe(zi,6),reihe(ni,2)];x+=w+SATZ.nachTakt;letzterAbstand=SATZ.nachTakt}
  else if(mitSchl||tonart)x+=SATZ.vorNoten-letzterAbstand+.3; // nach Schlüssel oder Vorzeichnung etwas mehr Luft vor der ersten Note
  else x+=SATZ.vorNoten-.3;
  /* Noten setzen: Kästen links und rechts, Platz nach dem Wert, Taktstriche in einer eigenen Lücke */
  const strichX=[];let prev=null;const start=x;
  N.forEach((e,idx)=>{
    const a=e.art;let links=0,breite,rechts;
    if(e.pause){const b=GB(e.name);breite=b[2]-b[0];e.kopfW=breite;links=b[0];rechts=b[2]+(a.punkte?SATZ.punktGap+.4:0)}
    else{
      const kn=a.kopf,b=GB(kn);e.kopfW=GW(kn);breite=e.kopfW;
      if(e.vorzeichen){const vb=GB(e.vorzeichen);e.vzW=vb[2]-vb[0];links=-(e.vzW+SATZ.vorzGap)}
      rechts=breite;
      if(a.punkte)rechts=breite+SATZ.punktGap+.4;
      if(a.stiel){
        if(e.richtung>0){const flagR=e.fahne?e.kopfW-.12+GW(['','flag8thUp','flag16thUp','flag32ndUp'][e.fahne]):e.kopfW;rechts=Math.max(rechts,flagR)}
        else{const flagR=e.fahne?GW(['','flag8thDown','flag16thDown','flag32ndDown'][e.fahne]):0.12;rechts=Math.max(rechts,flagR)}}}
    e.links=links;e.rechts=rechts;
    let kx;
    if(!prev)kx=start-links;
    else{
      const strich=prev.taktende&&o.taktstriche,luecke=strich?2*SATZ.taktSeite+(gravur.thinBarlineThickness):SATZ.mindest;
      kx=Math.max(prev.x+platz(prev.d)+(strich?.6:0),prev.x+prev.rechts+luecke-links)}
    e.x=kx;
    if(prev&&prev.taktende&&o.taktstriche)strichX.push({i:prev.i,x:(prev.x+prev.rechts+(e.x+e.links))/2});
    prev=e});
  /* Ende der Zeile */
  let ende=N.length?prev.x+prev.rechts:x;
  const abschluss=[];
  const ganzerTakt=N.length&&N[N.length-1].taktende;
  let schlussX=null,endstrichX=null;
  if(o.schluss){schlussX=ende+SATZ.nachNote;ende=schlussX+gravur.thinBarlineThickness/2+gravur.barlineSeparation+gravur.thickBarlineThickness+.6}
  else if(o.taktstriche&&ganzerTakt&&!riss.rechts){endstrichX=ende+SATZ.nachNote;ende=endstrichX+.7}
  else ende+=SATZ.nachNote;
  /* Dehnen auf eine feste Breite: Abstände zwischen den Noten wachsen, die Zeichen selbst nicht */
  const ersteX=N.length?N[0].x:0;
  if(o.breite>0&&N.length>1){
    const soll=o.breite/SP,spanne=prev.x-ersteX,extra=soll-ende-.5; // .5: Rand rechts
    if(extra>0&&spanne>0){
      const lam=1+extra/spanne;
      N.forEach(e=>{e.x=ersteX+(e.x-ersteX)*lam});
      strichX.length=0;
      N.forEach((e,idx)=>{if(idx&&N[idx-1].taktende&&o.taktstriche)strichX.push({i:N[idx-1].i,x:(N[idx-1].x+N[idx-1].rechts+(e.x+e.links))/2})});
      const delta=extra*(1);
      if(schlussX!==null)schlussX+=delta;if(endstrichX!==null)endstrichX+=delta;ende+=delta}}
  const breiteSp=ende+.5;
  /* Kästen der Noten */
  N.forEach(e=>{
    const a=e.art,yy=y(e.stufe);
    if(e.pause){
      const b=GB(e.name),yo=e.name==='restWhole'?y(6):y(4); // Ganzpause hängt an der vierten Linie, die anderen stehen auf der Mitte
      e.pauseX=e.x;e.pauseY=yo;
      kasten('pause',e.i,e.x+b[0],e.x+b[2],yo-b[3],yo-b[1]);
      if(a.punkte&&e.name!=='restWhole'){e.punktX=e.x+(b[2])+SATZ.punktGap;e.punktY=yo-.0;kasten('punkt',e.i,e.punktX,e.punktX+.4,e.punktY-.2,e.punktY+.2)}
      return}
    const kb=GB(a.kopf);
    e.y=yy;kasten('kopf',e.i,e.x,e.x+e.kopfW,yy-.5,yy+.5);
    if(e.vorzeichen){const vb=GB(e.vorzeichen);e.vzX=e.x-SATZ.vorzGap-e.vzW-vb[0];kasten('vorzeichen',e.i,e.vzX+vb[0],e.vzX+vb[2],yy-vb[3],yy-vb[1])}
    if(a.punkte){const sp1=e.stufe%2===0?1:0; // auf der Linie: Punkt in den Zwischenraum darüber
      e.punktX=e.x+e.kopfW+SATZ.punktGap;e.punktY=yy-sp1*.5;kasten('punkt',e.i,e.punktX,e.punktX+.4,e.punktY-.2,e.punktY+.2)}
    if(a.stiel){
      const dir=e.richtung,anker=G(a.kopf==='noteheadWhole'?'noteheadHalf':a.kopf).a,xs=dir>0?e.x+anker.stemUpSE[0]-.06:e.x+.06;
      const ys=yy-dir*(dir>0?anker.stemUpSE[1]:-anker.stemDownNW[1]);
      let L=SATZ.stiel+(a.faehn>=2?.5*(a.faehn-1):0);
      const mitte=y(4),bis=Math.abs(ys-mitte);if(dir>0?ys-L>mitte:ys+L<mitte)L=Math.max(L,bis);
      const ye=ys-dir*L;
      e.stielX=xs;e.stielY1=ys;e.stielY2=ye;
      if(!e.gruppe)kasten('stiel',e.i,xs-.06,xs+.06,Math.min(ys,ye),Math.max(ys,ye)); // Stiele einer Balkengruppe entstehen mit dem Balken
      if(e.fahne){
        const name=['','flag8th','flag16th','flag32nd'][e.fahne]+(dir>0?'Up':'Down'),gb=GB(name),an=G(name).a[dir>0?'stemUpNW':'stemDownSW'];
        const ox=xs-.06,oy=ye+an[1];
        e.flagName=name;e.flagX=ox;e.flagY=oy;
        kasten('faehnchen',e.i,ox+gb[0],ox+gb[2],oy-gb[3],oy-gb[1])}}
    if(e.staccato&&a.kopf!=='noteheadWhole'){
      const dir=a.stiel?e.richtung:-1,gb=GB(dir>0?'articStaccatoBelow':'articStaccatoAbove');
      const dy=dir>0?(.5+.45+.17):-(.5+.45+.17);e.stacX=e.x+e.kopfW/2-(gb[2]-gb[0])/2;e.stacY=yy+dy;e.stacOY=e.stacY+(dir>0?-.168:.168);e.stacName=dir>0?'articStaccatoBelow':'articStaccatoAbove';
      kasten('staccato',e.i,e.stacX,e.stacX+(gb[2]-gb[0]),e.stacY-.17,e.stacY+.17)}
    /* Hilfslinien */
    e.hilfslinien=[];
    for(let s=-2;s>=e.stufe;s-=2)e.hilfslinien.push(s);
    for(let s=10;s<=e.stufe;s+=2)e.hilfslinien.push(s)});
  /* Balken: ein Parallelogramm je Ebene (Dicke 0,5), Neigung nach dem Verlauf der Köpfe, begrenzt; die Hälse reichen bis an die Außenkante */
  const balken=[];
  gruppen.forEach((g,gi)=>{
    const dir=g.dir,xf=g[0].stielX,xl=g[g.length-1].stielX,mitte=y(4),dirB=dir>0?1:-1,dicke=.5,ebene=.75;
    const lmin=3+ebene*(g.nb-1);
    const m=xl>xf?Math.max(-.25,Math.min(.25,.5*(g[g.length-1].y-g[0].y)/(xl-xf))):0;
    let y0=dir>0?Infinity:-Infinity;
    g.forEach(e=>{const dx=m*(e.stielX-xf),c=dir>0?Math.min(e.stielY1-lmin,mitte)-dx:Math.max(e.stielY1+lmin,mitte)-dx;y0=dir>0?Math.min(y0,c):Math.max(y0,c)});
    const aussen=x=>y0+m*(x-xf);
    g.forEach(e=>{e.stielY2=aussen(e.stielX);kasten('stiel',e.i,e.stielX-.06,e.stielX+.06,Math.min(e.stielY1,e.stielY2),Math.max(e.stielY1,e.stielY2),{grp:gi})});
    const poly=(xa,xb,ebenenNr)=>{
      const o0=dirB*ebenenNr*ebene,ya=aussen(xa)+o0,yb=aussen(xb)+o0,pts=[[xa,ya],[xb,yb],[xb,yb+dirB*dicke],[xa,ya+dirB*dicke]];
      balken.push({pts,g:gi});
      /* Kästen je Stück zwischen zwei Hälsen (ein langer schräger Balken hätte sonst einen viel zu großen Kasten) */
      const xs=[xa,...g.map(e=>e.stielX).filter(v=>v>xa+.2&&v<xb-.2),xb];
      for(let k=0;k+1<xs.length;k++){const u=aussen(xs[k])+o0,v=aussen(xs[k+1])+o0;kasten('balken',-3,xs[k],xs[k+1],Math.min(u,v,u+dirB*dicke,v+dirB*dicke),Math.max(u,v,u+dirB*dicke,v+dirB*dicke),{grp:gi})}};
    poly(xf-.06,xl+.06,0);
    for(let lv=1;lv<g.nb;lv++){
      let k=0;
      while(k<g.length){
        if(g[k].art.faehn<=lv){k++;continue}
        let j=k;while(j+1<g.length&&g[j+1].art.faehn>lv)j++;  // Lauf aufeinanderfolgender Noten mit mindestens lv+1 Balken
        if(j>k)poly(g[k].stielX-.06,g[j].stielX+.06,lv);
        else if(k===0)poly(g[k].stielX-.06,g[k].stielX+1.0,lv);  // einzelne kurze Note: Teilbalken zur Mitte der Gruppe hin
        else poly(g[k].stielX-1.0,g[k].stielX+.06,lv);
        k=j+1}}
    g.aussen=aussen;g.m=m});
  /* Taktstriche */
  const striche=strichX.map(s=>({x:s.x,i:s.i}));
  if(endstrichX!==null)striche.push({x:endstrichX,i:N[N.length-1].i,ende:true});
  striche.forEach(s=>kasten('taktstrich',s.i,s.x-gravur.thinBarlineThickness/2,s.x+gravur.thinBarlineThickness/2,y(8),y(0),{ende:!!s.ende}));
  let schluss=null;
  if(schlussX!==null){
    const th=gravur.thinBarlineThickness,sep=gravur.barlineSeparation,dk=gravur.thickBarlineThickness;
    kasten('taktstrich',N.length?N[N.length-1].i:-1,schlussX-th/2,schlussX+th/2,y(8),y(0),{schluss:true});
    const dx=schlussX+th/2+sep;kasten('schlussstrich',N.length?N[N.length-1].i:-1,dx,dx+dk,y(8),y(0),{schluss:true});schluss={thinX:schlussX,dickX:dx,dick:dk}}
  /* Haltebögen */
  const boegen=[];
  N.forEach((e,idx)=>{
    if(!e.bindung||e.pause)return;
    const nach=N[idx+1];if(!nach||nach.pause||nach.stufe!==e.stufe)return;
    const unten=e.richtung<0?false:true,dir=unten?1:-1; // Stiele nach oben: Bogen unten; Stiele nach unten: Bogen oben
    const xa=e.x+e.kopfW/2+.3,xb=nach.x+nach.kopfW/2-.3,ya=e.y+dir*.65;
    boegen.push({xa,xb,y:ya,dir,i:e.i});
    kasten('bogen',e.i,xa,xb,Math.min(ya,ya+dir*.4),Math.max(ya,ya+dir*.4))});
  /* Bogen über den Zeilenwechsel: ein kurzes Stück am Zeilenende (letzte Note gebunden) und eines am Anfang der nächsten Zeile (opt.vorBindung) */
  const halbBogen=(e,aus)=>{const dir=e.richtung<0?-1:1,c=e.x+e.kopfW/2,ya=e.y+dir*.65,xa=aus?c+.3:c-2.6,xb=aus?c+2.6:c-.3;
    boegen.push({xa,xb,y:ya,dir,i:e.i,halb:true});kasten('bogen',e.i,xa,xb,Math.min(ya,ya+dir*.4),Math.max(ya,ya+dir*.4))};
  if(N.length){const l=N[N.length-1],f=N[0];if(l.bindung&&!l.pause)halbBogen(l,true);if(o.vorBindung&&!f.pause)halbBogen(f,false)}
  /* Triolen: unter einem Balken nur die Ziffer 3 am Balken, sonst die Klammer mit der Ziffer */
  const triolen=triGruppen;
  triolen.forEach(g=>{
    const gb=GB('tuplet3'),gr=g[0].gruppe;
    if(gr&&g.every(e=>e.gruppe===gr)){
      const xm=(g[0].stielX+g[g.length-1].stielX)/2,yb=gr.aussen(xm),oy=gr.dir>0?yb-.45:yb+.45+gb[3];
      g.tr={ziffer:true,x:xm,y:oy};
      kasten('triole',g[0].i,xm-(gb[2]-gb[0])/2,xm+(gb[2]-gb[0])/2,oy-gb[3],oy-gb[1],{});
      g.forEach(e=>{e.triole=g.tr});return}
    const x0=g[0].x,x1=g[g.length-1].x+g[g.length-1].kopfW;
    const oben=Math.min(...g.map(e=>Math.min(e.y-.5,e.stielY2!==undefined?e.stielY2:1e9)));
    const by=Math.max(oben-.9,(gb[3]-gb[1])+.4);
    g.tr={x0,x1,y:by};
    kasten('triole',g[0].i,(x0+x1)/2-(gb[2]-gb[0])/2,(x0+x1)/2+(gb[2]-gb[0])/2,by-gb[3],by-gb[1],{x0,x1,y:by});
    g.forEach(e=>{e.triole=g.tr})});
  return{breite:breiteSp*SP,breiteSp,N,z,anfang,striche,schluss,boegen,balken,gruppen,triolen,tonart,mitSchl,mitTakt,zaehler,nenner,riss,y,laenge:noten.length,pausen:N.filter(e=>e.pause).length,
    kasten:z.map(k=>({art:k.art,i:k.i,grp:k.grp,x0:k.x0,x1:k.x1,y0:k.y0,y1:k.y1}))}}

/* noten: [[Ton, Dauer in Achteln, Zeichen?]]; Ton 'r' ist eine Pause; Zeichen: b = Haltebogen zur nächsten Note, s = Staccato. takt: '4/4', name (optional, nur wenn der Name bekannt ist) kommt in die Beschriftung.
   Rückgabe: SVG als Text. Ungültige Eingaben werfen einen Fehler.
   opt (alles freiwillig, ohne opt wie bisher): schluessel (Violinschlüssel vorn), taktangabe:false (ohne Taktzahlen), taktstriche (zwischen den Takten), schluss (Schlussstrich),
   riss:{links,rechts} (gezackte Risskante am Rand), tonart (Zahl der Vorzeichen: 2 = zwei Kreuze, -2 = zwei Be; die Noten bleiben wie sie klingen, Vorzeichen stehen nur, wo sie nötig sind),
   breite (Breite in SVG-Einheiten: ist die Zeile schmaler, wachsen die Abstände zwischen den Noten, bis sie die Breite füllt),
   vorBindung (die erste Note ist an die letzte der Zeile davor gebunden: kurzer Bogen am Anfang; ein Bogen am Ende der Zeile entsteht von selbst, wenn die letzte Note gebunden ist). */
function notenbild(noten,takt,name,opt){
  const S=notensatz(noten,takt,opt),SPK=SP,k=SP/NOTENSCHRIFT.einheit;
  const g=(n,x,y,cls,extra)=>{const gl=G(n);return `<path class="${cls}" fill="#222" d="${gl.d}" transform="translate(${rd(x*SPK)} ${rd(y*SPK)}) scale(${k} ${-k})"${extra||''}/>`};
  const breite=rd(S.breite),gravur=NOTENSCHRIFT.gravur,Y=s=>rd(S.y(s)*SPK);
  const riss=S.riss;
  let svg=`<svg class="noten" viewBox="0 0 ${breite} 40" role="img" aria-label="Notenbild${name?' '+String(name).replace(/[&<>"]/g,' '):''} im ${S.zaehler}/${S.nenner}-Takt, ${S.laenge-S.pausen} Noten${S.pausen?', '+S.pausen+(S.pausen===1?' Pause':' Pausen'):''}${S.mitSchl?', mit Schlüssel':''}${S.tonart?', mit '+Math.abs(S.tonart)+(S.tonart>0?(S.tonart===1?' Kreuz':' Kreuzen'):(S.tonart===-1?' Be':' Been'))+' vorgezeichnet':''}${schlussText(S)}${riss.links?', links abgerissen':''}${riss.rechts?', rechts abgerissen':''}">`;
  for(let i=0;i<5;i++)svg+=`<line class="ls" x1="${rd(SATZ.rand*SPK-.0)}" x2="${rd(breite-SATZ.rand*SPK)}" y1="${Y(i*2)}" y2="${Y(i*2)}"/>`;
  if(S.mitSchl)svg+=g('gClef',S.anfang.schluessel,S.y(2),'sl',' style="fill:#222;stroke:none"'); // Klasse sl wie bisher (Tests, welt.css setzt sie auf Linie, darum der Stil am Zeichen)
  if(S.anfang.tonart)S.anfang.tonart.forEach(a=>svg+=g(S.tonart>0?'accidentalSharp':'accidentalFlat',a.x,S.y(a.stufe),'vorz',` data-vz="${S.tonart>0?'kreuz':'be'}" data-vorzeichnung="1"`));
  if(S.anfang.takt)S.anfang.takt.forEach(reihe=>{
    const ziffern=reihe.map(t=>t.c).join('');
    if(reihe.length===1)svg+=g('timeSig'+reihe[0].c,reihe[0].x,reihe[0].y,'tk',` data-ziffer="${ziffern}"`);
    else svg+=`<g class="tk" data-ziffer="${ziffern}">${reihe.map(t=>g('timeSig'+t.c,t.x,t.y,'tz')).join('')}</g>`});
  S.striche.forEach(s=>svg+=`<line class="tl" x1="${rd(s.x*SPK)}" x2="${rd(s.x*SPK)}" y1="${Y(8)}" y2="${Y(0)}" style="stroke-width:${rd(gravur.thinBarlineThickness*SPK*100)/100}"/>`);
  if(S.schluss){
    svg+=`<line class="tl" x1="${rd(S.schluss.thinX*SPK)}" x2="${rd(S.schluss.thinX*SPK)}" y1="${Y(8)}" y2="${Y(0)}" style="stroke-width:${rd(gravur.thinBarlineThickness*SPK*100)/100}"/>`;
    svg+=`<rect class="ss" x="${rd(S.schluss.dickX*SPK)}" y="${Y(8)}" width="${rd(S.schluss.dick*SPK)}" height="${rd(SPK*4)}"/>`}
  const zacke=x=>{let pts=[];for(let k=0;k<=10;k++)pts.push(`${(x+(k%2?1.3:-1.3)).toFixed(1)},${(2+k*3.6).toFixed(1)}`);return `<polyline class="riss" points="${pts.join(' ')}"/>`};
  if(riss.links)svg+=zacke(1.8);
  if(riss.rechts)svg+=zacke(breite-1.8);
  S.N.forEach(e=>{
    if(e.pause){svg+=g(e.name,e.pauseX,e.pauseY,'paus');if(e.punktX!==undefined)svg+=g('augmentationDot',e.punktX,e.punktY,'pk');return}
    const a=e.art,cx=e.x+e.kopfW/2;
    e.hilfslinien.forEach(s=>svg+=`<line class="hl" x1="${rd((e.x-.4)*SPK)}" x2="${rd((e.x+e.kopfW+.4)*SPK)}" y1="${Y(s)}" y2="${Y(s)}"/>`);
    if(e.vorzeichen)svg+=g(e.vorzeichen,e.vzX,e.y,'vorz',` data-vz="${e.alter===1?'kreuz':e.alter===-1?'be':'aufl'}"`);
    /* Der Ellipsen-Marker: das Spiel sucht Notenköpfe über ellipse.n (Mitlesen, welt.css); er liegt unter dem Kopf der Schrift und bleibt unsichtbar, solange die Note nicht klingt */
    const hohl=a.kopf!=='noteheadBlack';
    svg+=`<ellipse class="n${hohl?' offen':''}" cx="${rd(cx*SPK)}" cy="${rd(e.y*SPK)}" rx="${rd((hohl?.28:.42)*SPK)}" ry="${rd((hohl?.12:.26)*SPK)}" transform="rotate(-24 ${rd(cx*SPK)} ${rd(e.y*SPK)})" style="${hohl?'stroke-width:0':''}"/>`;
    svg+=g(a.kopf,e.x,e.y,'kopf');
    if(a.punkte)svg+=g('augmentationDot',e.punktX,e.punktY,'pk');
    if(a.stiel)svg+=`<line class="st" x1="${rd(e.stielX*SPK)}" x2="${rd(e.stielX*SPK)}" y1="${rd(e.stielY1*SPK)}" y2="${rd(e.stielY2*SPK)}"/>`;
    if(e.fahne)svg+=g(e.flagName,e.flagX,e.flagY,'flg');
    if(e.stacName)svg+=g(e.stacName,e.stacX,e.stacOY,'stac')});
  S.boegen.forEach(b=>{
    const xa=b.xa*SPK,xb=b.xb*SPK,ya=b.y*SPK,h=b.dir*.62*SPK,dk=b.dir*.22*SPK,xm=(xa+xb)/2;
    svg+=`<path class="bg" fill="#222" d="M${rd(xa)} ${rd(ya)}Q${rd(xm)} ${rd(ya+h*1.6)} ${rd(xb)} ${rd(ya)}Q${rd(xm)} ${rd(ya+h*1.6-dk*2)} ${rd(xa)} ${rd(ya)}Z"/>`});
  S.balken.forEach(b=>svg+=`<path class="bk" fill="#222" d="M${b.pts.map(p=>rd(p[0]*SPK)+' '+rd(p[1]*SPK)).join('L')}Z"/>`);
  S.triolen.forEach(gr=>{
    const t=gr.tr,gb=GB('tuplet3');
    if(t.ziffer){svg+=g('tuplet3',t.x-(gb[2]-gb[0])/2-gb[0],t.y,'trl');return}
    const xm=(t.x0+t.x1)/2,w=gb[2]-gb[0],by=t.y;
    svg+=g('tuplet3',xm-w/2-gb[0],by,'trl');
    const dy=by-(gb[3]-gb[1])/2,lw=rd(gravur.tupletBracketThickness*SPK*100)/100,l1=xm-w/2-.35,l2=xm+w/2+.35;
    svg+=`<polyline class="trk" fill="none" stroke="#222" stroke-width="${lw}" points="${rd(t.x0*SPK)},${rd((dy+.5)*SPK)} ${rd(t.x0*SPK)},${rd(dy*SPK)} ${rd(l1*SPK)},${rd(dy*SPK)}"/>`;
    svg+=`<polyline class="trk" fill="none" stroke="#222" stroke-width="${lw}" points="${rd(l2*SPK)},${rd(dy*SPK)} ${rd(t.x1*SPK)},${rd(dy*SPK)} ${rd(t.x1*SPK)},${rd((dy+.5)*SPK)}"/>`});
  return svg+'</svg>'}
const schlussText=S=>S.schluss?', mit Schlussstrich':'';

/* Prüfung eines gesetzten Notenbilds: meldet, wo sich Kästen von Zeichen überschneiden, die einander nicht berühren dürfen
   (Taktstrich gegen Kopf, Vorzeichen, Punkt, Fähnchen, Stiel, Pause; Vorzeichen gegen die Note davor; Köpfe gegeneinander; Zeilenanfang gegen die erste Note).
   Rückgabe {breite, kaesten, ueberschneidungen:[{a,b}]}; leere Liste = sauber gesetzt. Die Kästen stehen in Linienabständen (siehe SP). */
function notenbildPruefung(noten,takt,opt){
  const S=notensatz(noten,takt,opt);
  return{breite:S.breite,breiteSp:S.breiteSp,kaesten:S.kasten,ueberschneidungen:kaestenPruefen(S.z),striche:S.striche.length}}
/* Kern der Prüfung (auch einzeln zu testen): Kästen {art,i,x0,x1,y0,y1}; gleiche Note (i) und Zeichen, die sich berühren dürfen, sind ausgenommen */
function kaestenPruefen(z){
  const aus=[];
  const gruppe=['stiel','balken','faehnchen'];
  const gleichNote=(a,b)=>(a.i===b.i&&a.i>=0)||(a.grp!==undefined&&a.grp===b.grp&&gruppe.includes(a.art)&&gruppe.includes(b.art)); // Hälse und Balken einer Gruppe gehören zusammen
  const frei=(a,b)=>a.x1<=b.x0+1e-9||b.x1<=a.x0+1e-9||a.y1<=b.y0+1e-9||b.y1<=a.y0+1e-9;
  const ausnahmen=new Set(['bogen','triole']);
  for(let i=0;i<z.length;i++)for(let j=i+1;j<z.length;j++){
    const a=z[i],b=z[j];
    if(ausnahmen.has(a.art)||ausnahmen.has(b.art))continue;
    if(gleichNote(a,b))continue;
    if(a.art==='tonart'&&b.art==='tonart')continue;
    if(a.art==='taktangabe'&&b.art==='taktangabe')continue;
    if(!frei(a,b))aus.push({a:{art:a.art,i:a.i},b:{art:b.art,i:b.i},kasten:[a,b].map(k=>({x0:k.x0,x1:k.x1,y0:k.y0,y1:k.y1}))})}
  return aus}
