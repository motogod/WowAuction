import type {Locale} from './locales';
// Stable source phrases are also used by imported category labels; game item names use official locale data.
const rows=`
掉落資料尚未收錄|Loot data not yet recorded|아직 전리품 정보가 등록되지 않았습니다

混合來源|Mixed sources|다양한 출처
掉落怪物|Dropped by|드롭 몬스터

回到副本介紹|Back to instance details|인스턴스 소개로

全部展開|Expand all|모두 펼치기
全部收合|Collapse all|모두 접기

暫未收錄|Not yet recorded|아직 등록되지 않음

返回副本列表|Back to instances|인스턴스 목록으로
首領清單|Boss list|우두머리 목록
首領|Bosses|우두머리
額外收錄首領|Additional recorded boss|추가 기록된 우두머리
件符合物品|matching items|일치하는 아이템

依副本與首領查詢掉落物品；搜尋物品可標示對應的副本與首領。|Browse loot by instance and boss; item searches highlight matching instances and bosses.|인스턴스와 우두머리별 전리품을 확인하고 아이템 검색으로 해당 위치를 찾으세요.
搜尋所有副本的掉落物品|Search loot across all instances|모든 인스턴스 전리품 검색
符合的副本|Matching instances|일치하는 인스턴스
亮框代表搜尋命中，實色代表目前選取|Outlines mark matches; solid color marks the current selection|테두리는 검색 결과, 단색은 현재 선택을 나타냅니다
地下城|Dungeons|던전
搜尋副本名稱|Search instance names|인스턴스 이름 검색
找不到符合條件的副本|No matching instances|일치하는 인스턴스가 없습니다
適合等級|Recommended level|권장 레벨
人數|Players|인원
尚未提供|Not provided|정보 없음
永恆新增|New in Forever|영원 신규
開放狀態待確認|Availability unconfirmed|개방 여부 미확인
掉落確認與掉落率分開標示；經典版參考率不代表永恆實際機率。|Drop confirmation and rates are separate; Classic reference rates may differ in Forever.|드롭 확인 여부와 확률은 별개이며 클래식 참고 확률은 영원의 실제 확률과 다를 수 있습니다.
搜尋此副本的掉落物品|Search loot in this instance|이 인스턴스 전리품 검색
首領篩選|Boss filter|우두머리 필터
全部首領與怪物|All bosses and creatures|모든 우두머리와 몬스터
其他怪物掉落|Other creature drops|기타 몬스터 전리품
筆掉落紀錄|drop records|드롭 기록
筆掉落|drops|드롭
目前沒有符合條件的掉落紀錄|No matching drop records|일치하는 드롭 기록이 없습니다
未收錄不代表遊戲內不會掉落。|Missing records do not mean the item cannot drop in game.|기록이 없다고 게임에서 드롭되지 않는 것은 아닙니다.
掉落率未提供|Drop rate not provided|드롭 확률 정보 없음
來源提供|Source-reported|출처 제공
搜尋所有聲望勢力下的獎勵|Search rewards across all reputations|모든 평판 보상 검색
發亮外框表示搜尋命中，實心底色表示目前查看的勢力。|Glowing outlines mark matches; a solid background marks the faction being viewed.|빛나는 테두리는 검색 결과, 단색 배경은 현재 보고 있는 세력을 나타냅니다.
找不到符合的聲望獎勵|No matching reputation rewards|일치하는 평판 보상이 없습니다

可重複繳交|Repeatable turn-in|반복 반납 가능
可重複繳交（經典版參考，實際條件以遊戲內為準）|Repeatable turn-in (Classic reference; check conditions in game)|반복 반납 가능 (클래식 참고, 실제 조건은 게임에서 확인)

參考依據|Evidence|참고 근거
聲望任務|Reputation quests|평판 퀘스트
任務名稱|Quest name|퀘스트 이름

任務道具與目標|Quest items and objectives|퀘스트 아이템 및 목표
需求道具|Required items|필요 아이템
任務提供道具|Provided quest items|퀘스트 제공 아이템
固定獎勵|Guaranteed rewards|확정 보상
可選獎勵（擇一）|Choose one reward|선택 보상 (하나 선택)
經驗值|Experience|경험치
金錢|Money|금액
經典版任務參考，永恆的道具需求與數量可能不同，請以遊戲內為準。|Classic quest reference: Forever item requirements and quantities may differ. Check in game.|클래식 퀘스트 참고 자료입니다. Forever의 필요 아이템 및 수량은 다를 수 있으니 게임에서 확인하세요.

查看聲望任務|View reputation quests|평판 퀘스트 보기
收合任務|Collapse quests|퀘스트 접기
目前清單僅包含已收錄明細的任務，並非全部聲望任務。|This list includes only quests with recorded details, not every reputation quest.|이 목록에는 세부 정보가 수록된 퀘스트만 표시되며 모든 평판 퀘스트가 포함되지는 않습니다.

目前的品質或類別篩選沒有符合配方，請調整條件或清除篩選。|No recipes match the current quality or category filters. Adjust or clear the filters.|현재 품질 또는 분류 필터와 일치하는 제작법이 없습니다. 필터를 조정하거나 초기화하세요.
全部類型|All types|모든 유형
配方成品類別|Crafted item categories|제작 아이템 분류
向左捲動類別|Scroll categories left|분류 왼쪽으로 스크롤
向右捲動類別|Scroll categories right|분류 오른쪽으로 스크롤
搜尋拍賣物品|Search auction items|경매 아이템 검색
製作取得|Crafted|제작으로 획득
配方書取得方式與條件|Recipe book sources and requirements|제작법 책 획득 경로 및 조건
聲望門檻|Required reputation|필요 평판
配方書的具體取得方式尚待確認。|The recipe book acquisition method is not yet confirmed.|제작법 책의 구체적인 획득 방법은 아직 미확인입니다.
已確認製作關聯；學習方式尚未收錄。|Crafting relation recorded; the learning method is not yet recorded.|제작 관계는 확인되었으나 습득 방법은 아직 미등록입니다.

最低接取等級|Minimum level|최소 수락 레벨
官方任務資料|Official quest data|공식 퀘스트 정보
任務內容|Quest description|퀘스트 내용
補充參考|Supplemental reference|보충 참고 자료
接取任務|Quest giver|퀘스트 시작 NPC
回報任務|Turn in to|퀘스트 완료 NPC
前置任務|Prerequisite quest|선행 퀘스트
查看參考原文|View reference|참고 원문 보기
任務詳情暫時無法載入。|Quest details are temporarily unavailable.|퀘스트 상세 정보를 일시적으로 불러올 수 없습니다.
載入任務詳情|Loading quest details|퀘스트 상세 정보 불러오는 중
無效的任務。|Invalid quest.|잘못된 퀘스트입니다.


任務獎勵|Quest reward|퀘스트 보상
任務等級|Quest level|퀘스트 레벨
專業|Profession|전문기술
回拍賣場|Back to auctions|경매장으로 돌아가기
專業配方|Profession recipes|전문기술 제작법
探索製作與學習目標|Explore crafting and learning goals|제작 및 학습 목표 살펴보기
依專業瀏覽已收錄配方、製作產物與材料。|Browse recorded recipes, crafted items and reagents by profession.|전문기술별로 등록된 제작법, 제작 아이템과 재료를 살펴보세요.
筆配方|recipes|개 제작법
專業分類|Professions|전문기술 분류
全部專業|All professions|모든 전문기술
其他技能書|Other skill books|기타 기술서
技能需求|Required skill|필요 숙련도
未收錄|Not recorded|미등록
配方書|Recipe book|제작법 책
製作配方|Crafting recipe|제작법
製作產物|Crafted item|제작 아이템
查看詳情|Details|상세 보기
學習來源未收錄|Learning source not recorded|습득 경로 미등록
材料明細尚未收錄。|Reagent details have not been recorded.|재료 상세 정보가 등록되지 않았습니다.
點擊物品名稱可查看屬性與取得來源。|Select an item name to view its properties and acquisition sources.|아이템 이름을 선택하면 속성과 획득 경로를 볼 수 있습니다.
搜尋物品名稱|Search item names|아이템 이름 검색
搜尋配方或成品|Search recipes or crafted items|제작법 또는 제작 아이템 검색
搜尋配方、成品或物品|Search recipes, crafted items or items|제작법, 제작 아이템 또는 아이템 검색
符合條件|Matching|검색 결과
技能需求由高到低；未收錄等級排最後。|Required skill: highest first; unknown levels appear last.|필요 숙련도 높은 순; 미등록 숙련도는 마지막에 표시됩니다.
配方資料尚未準備。|Recipe data is not ready yet.|제작법 데이터가 아직 준비되지 않았습니다.
配方資料暫時無法載入。|Recipe data is temporarily unavailable.|제작법 데이터를 일시적으로 불러올 수 없습니다.
找不到符合條件的配方|No matching recipes|일치하는 제작법이 없습니다
配方／產物|Recipe / crafted item|제작법 / 제작 아이템
已知取得方式|Recorded sources|등록된 획득 경로
配方分頁|Recipe pagination|제작법 페이지 탐색
收錄範圍依現有資料；技能需求、材料或來源缺漏時不推算。|Coverage follows available records; missing skill requirements, reagents or sources are not inferred.|현재 등록된 자료를 기준으로 하며, 누락된 숙련도, 재료 또는 획득 경로는 추정하지 않습니다.
「其他技能書」包含尚無專業分類的技能書。|Other skill books includes books without a recorded profession.|기타 기술서에는 전문기술 분류가 없는 기술서가 포함됩니다.
配方書與製作紀錄尚未全部對應，僅整併已確認的關係。|Recipe books and crafting records are not fully linked; only verified matches are merged.|제작법 책과 제작 기록의 연결이 일부 누락되어 있으며, 확인된 관계만 통합합니다.
製作資料更新|Crafting data updated|제작 데이터 갱신

已收錄聲望關聯；具體取得方式尚待確認。|Reputation association recorded; the exact acquisition method is unconfirmed.|평판 관련 정보가 등록되어 있으나 구체적인 획득 방법은 미확인입니다.
隱藏待確認變體|Hide unconfirmed variants|미확인 변형 숨기기
顯示待確認變體|Show unconfirmed variants|미확인 변형 표시
可取得狀態待確認|Availability unconfirmed|획득 가능 여부 미확인
聲望門檻：經典版參考|Standing: Classic reference|평판 조건: 클래식 참고
購買參考價|Reference purchase price|참고 구매 가격
經典版價格|Classic price|클래식 가격
每組|Per stack|묶음당
價格為未折扣的購買參考價；部分門檻與商人來自經典版資料，並非永恆實測。|Prices are reference purchase prices before discounts. Some gates and vendors use Classic references, not Forever observations.|가격은 할인 전 참고 구매 가격입니다. 일부 조건과 상인은 영원 실측이 아닌 클래식 참고 자료입니다.
聲望門檻交叉核對|Reputation gate cross-check|평판 조건 교차 확인

聲望獎勵|Reputation rewards|평판 보상
聲望勢力|Factions|평판 세력
搜尋聲望勢力|Search factions|세력 검색
勢力陣營|Faction allegiance|진영
全部陣營|All factions|모든 진영
找不到符合條件的勢力|No matching faction|일치하는 세력 없음
探索艾澤拉斯的勢力|Explore the factions of Azeroth|아제로스의 세력 탐색
依勢力與聲望階段，查詢裝備、配方及其他可取得物品。|Browse equipment, recipes and other items by faction and reputation standing.|세력과 평판 등급별로 장비, 도안 및 기타 아이템을 확인하세요.
個勢力|factions|개 세력
筆物品資料|item records|개 아이템 정보
選擇聲望勢力|Choose a faction|세력 선택
件已收錄物品|recorded items|개 등록 아이템
搜尋此勢力的物品|Search this faction's items|이 세력의 아이템 검색
物品類型|Item type|아이템 유형
聲望階段|Reputation standing|평판 등급
全部物品|All items|모든 아이템
其他物品|Other items|기타 아이템
此勢力尚未收錄獎勵物品|No rewards recorded for this faction yet|이 세력의 보상이 아직 등록되지 않았습니다
試試其他聲望階段、物品類型或搜尋文字。|Try another standing, item type or search term.|다른 평판 등급, 아이템 유형 또는 검색어를 사용하세요.
資料未收錄不代表遊戲內沒有獎勵。|Missing records do not mean there are no rewards in the game.|데이터 미등록이 게임 내 보상이 없다는 의미는 아닙니다.
物品聲望需求|Item reputation requirement|아이템 평판 요구 조건
聲望相關商人|Related faction vendors|관련 세력 상인
來源參考|Source reference|출처 참고
商人清單為勢力相關資料，不代表每位商人皆販售上述所有物品。|These vendors are associated with this faction. Not every vendor sells all listed items.|이 세력과 관련된 상인 목록입니다. 모든 상인이 위의 모든 아이템을 판매하는 것은 아닙니다.
獎勵依資料收錄的最低聲望階段分組；較高聲望通常可取得較低階段獎勵。|Rewards are grouped by recorded minimum standing. Higher standings usually include lower-tier rewards.|보상은 등록된 최소 평판 등급으로 분류됩니다. 상위 등급에서는 일반적으로 하위 등급 보상도 이용할 수 있습니다.
內容包含永恆與經典版參考；部分名稱尚無翻譯時保留原文，實際取得條件請以遊戲內為準。|Includes Forever and Classic references. Untranslated names retain their original text. Verify requirements in-game.|영원 및 클래식 참고 자료가 포함됩니다. 번역되지 않은 이름은 원문으로 표시됩니다. 실제 획득 조건은 게임에서 확인하세요.

目前職業、等級或陣營不符合此裝備條件|Your current class, level or faction does not meet the requirements|현재 직업, 레벨 또는 진영이 착용 조건에 맞지 않습니다

成長計畫|Progression|성장 계획
我的成長計畫|My progression plan|나의 성장 계획
你的下一段冒險|Your next adventure|다음 모험
體驗版|Preview|체험판
從一件想要的裝備，找到值得投入的副本、聲望與製作目標。|Start with an item and plan dungeons, reputation and crafting goals.|원하는 장비를 기준으로 던전, 평판, 제작 목표를 계획하세요.
計畫儲存在此瀏覽器|Plan saved in this browser|계획은 이 브라우저에 저장됩니다
資料版本|Data version|데이터 버전
職業定位|Combat role|전투 역할
近戰輸出|Melee DPS|근접 공격
遠程物理|Ranged physical|원거리 물리
法術輸出|Spell DPS|주문 공격
治療|Healer|치유
坦克|Tank|방어
戰士|Warrior|전사
聖騎士|Paladin|성기사
獵人|Hunter|사냥꾼
盜賊|Rogue|도적
牧師|Priest|사제
薩滿|Shaman|주술사
法師|Mage|마법사
術士|Warlock|흑마법사
德魯伊|Druid|드루이드
切換職業會清除已選裝備與目標；定位只調整評分偏好。|Changing class clears equipment and goals. Changing role adjusts scoring preferences.|직업을 바꾸면 장비와 목표가 초기화됩니다. 역할 변경은 점수 가중치만 조정합니다.
調整屬性權重|Adjust stat weights|능력치 가중치 조정
評分為屬性加權試算；未模擬天賦觸發、套裝效果、命中上限與戰鬥循環，不代表傷害提升。|Scores use stat weights, without talent procs, set bonuses, hit caps or rotations. They are not damage gains.|점수는 능력치 가중치만 반영합니다. 특성 발동, 세트 효과, 적중 상한, 전투 순환을 모의하지 않으며 피해 증가량이 아닙니다.
角色裝備部位|Equipment slots|장비 부위
我的裝備|My equipment|내 장비
尚未設定|Not set|미설정
選擇部位，規劃下一件裝備|Choose a slot to plan your next item|부위를 선택하고 다음 장비를 계획하세요
已加入目標|Added to goals|목표에 추가됨
目前選擇|Selected slot|선택한 부위
屬性評分|Stat score|능력치 점수
移除目前裝備|Remove current equipment|현재 장비 제거
從右側清單設定目前裝備，再比較升級差異。|Set your current equipment from the list to compare scores.|목록에서 현재 장비를 설정하면 점수를 비교할 수 있습니다.
裝備建議|Equipment suggestions|장비 제안
依穿戴條件與屬性偏好排序，先挑選，再安排取得方式。|Ranked by equip requirements and stat preferences. Choose an item, then plan its source.|착용 조건과 능력치 선호도로 정렬됩니다. 장비를 고른 후 획득 경로를 계획하세요.
搜尋候選裝備|Search equipment candidates|후보 장비 검색
搜尋裝備名稱|Search equipment names|장비 이름 검색
全部來源|All sources|모든 출처
取得方式|Acquisition method|획득 방법
副本|Dungeon|던전
聲望|Reputation|평판
製作|Crafting|제작
拍賣有刊登|Listed at auction|경매 등록됨
包含來源待補裝備|Include items with unknown sources|출처 미확인 장비 포함
已包含來源待補裝備|Including unknown sources|출처 미확인 장비 포함 중
目前沒有符合條件的裝備，試試其他部位、等級或來源。|No matching equipment. Try another slot, level or source.|일치하는 장비가 없습니다. 다른 부위, 레벨 또는 출처를 선택하세요.
需求等級|Required level|요구 레벨
取得來源待補|Source not yet recorded|획득 출처 미등록
設為目前裝備|Set as current gear|현재 장비로 설정
加入目標|Add to goals|목표에 추가
取得路徑與屬性|Sources and stats|획득 경로와 능력치
特殊效果未計入評分，可在物品介紹確認。|Special effects are excluded from scores. Check the item details.|특수 효과는 점수에 포함되지 않습니다. 아이템 설명을 확인하세요.
目前尚未收錄取得路徑，仍可先加入目標。|No source is recorded yet. You can still add this as a goal.|획득 경로가 아직 없습니다. 목표로 추가할 수는 있습니다.
目前市場沒有可用刊登|No available listing in this market|현재 시장에 등록 정보 없음
我的取得計畫|My acquisition plan|내 획득 계획
把想要的裝備，整理成可以逐步完成的冒險。|Turn your equipment goals into achievable adventures.|장비 목표를 단계별 모험으로 정리하세요.
依裝備看|By equipment|장비별
依活動看|By activity|활동별
先選一件想要的裝備|Choose an equipment goal first|원하는 장비를 먼저 선택하세요
加入目標後，這裡會整理你的副本、聲望與製作待辦。|Add goals to organize your dungeon, reputation and crafting tasks.|목표를 추가하면 던전, 평판, 제작 할 일이 정리됩니다.
裝備資料暫時無法載入|Equipment data is unavailable|장비 데이터를 불러올 수 없습니다
移除目標|Remove goal|목표 삭제
採用的取得路徑|Chosen acquisition path|선택한 획득 경로
自己製作|Craft myself|직접 제작
找人代工|Commission crafting|제작 의뢰
已學會配方|Recipe learned|도안 습득함
標記已學會配方|Mark recipe learned|도안 습득으로 표시
已取得，點擊恢復|Acquired, click to undo|획득 완료, 눌러 취소
標記已取得|Mark acquired|획득 완료로 표시
可推進|Advances|진행 가능
個裝備目標|equipment goals|장비 목표
目前聲望|Current reputation|현재 평판
目標階段|Target standing|목표 등급
已達門檻|Requirement met|조건 충족
目標皆已完成，或目前尚無可整理的取得路徑。|All goals are complete, or no acquisition paths are recorded.|모든 목표가 완료되었거나 기록된 획득 경로가 없습니다.
製作材料清單|Crafting materials|제작 재료 목록
尚缺|Still needed|부족 수량
已持有數量|Owned quantity|보유 수량
材料以每件目標所需的一次製作計算；隨機產量與未收錄材料不估算。|Materials cover one craft per goal. Random output and unknown materials are not estimated.|목표마다 제작 1회분을 계산합니다. 무작위 생산량과 미등록 재료는 추정하지 않습니다.
裝備與來源可能包含經典版參考；未確認內容均標記，角色與進度由你手動設定。|Equipment and sources may include Classic references, labeled when unconfirmed. Set your character and progress manually.|장비와 출처에는 확인되지 않은 클래식 참고 자료가 표시됩니다. 캐릭터와 진행도는 직접 설정하세요.
資料來源與授權|Sources and licensing|출처 및 라이선스
製作配方另使用既有 Blizzard 資料|Recipes also use existing Blizzard data|제작법에는 기존 Blizzard 데이터도 사용됩니다
需要聲望|Reputation required|필요 평판
永恆已確認|Confirmed in Forever|영원에서 확인됨
經典版參考|Classic reference|클래식 참고
遊戲資料參考|Client data reference|게임 데이터 참고
學習配方|Learn recipe|도안 습득
背部|Back|등
戒指一|Ring 1|반지 1
戒指二|Ring 2|반지 2
飾品一|Trinket 1|장신구 1
飾品二|Trinket 2|장신구 2
主手|Main hand|주장비
副手|Off hand|보조장비
遠程／聖物|Ranged / Relic|원거리 / 성물

回到頂部|Back to top|맨 위로

瀏覽器提醒|Browser notifications|브라우저 알림
開啟瀏覽器提醒|Enable browser notifications|브라우저 알림 켜기
關閉瀏覽器提醒|Disable browser notifications|브라우저 알림 끄기
切換分頁或最小化時，透過瀏覽器發送通知；網頁關閉後不會即時提醒。|Receive browser notifications when switching tabs or minimizing. No live alerts after closing the page.|탭을 전환하거나 최소화하면 브라우저 알림을 받습니다. 페이지를 닫으면 실시간 알림은 제공되지 않습니다.
此環境不支援瀏覽器提醒，請使用 HTTPS 或 localhost。|Browser notifications are unavailable here. Use HTTPS or localhost.|이 환경에서는 브라우저 알림을 사용할 수 없습니다. HTTPS 또는 localhost를 사용하세요.
瀏覽器提醒無法送出，請檢查瀏覽器與作業系統的通知設定。|Could not send the browser notification. Check browser and operating system notification settings.|브라우저 알림을 보내지 못했습니다. 브라우저와 운영체제의 알림 설정을 확인하세요.

Discord 提醒|Discord reminders|Discord 알림
已綁定|Connected|연결됨
已暫停|Paused|일시 중지됨
未綁定|Not connected|연결 안 됨
綁定後，到價提醒會由 Bot 傳送私訊；網頁關閉也能收到。|Once connected, the bot sends price alerts by DM, even when this website is closed.|연결하면 웹사이트를 닫아도 봇의 DM으로 가격 알림을 받습니다.
授權時會加入通知專用 Discord 伺服器，請允許該伺服器的私訊。|Authorization joins the notification Discord server. Please allow direct messages from that server.|인증하면 알림 전용 Discord 서버에 참여합니다. 해당 서버의 DM을 허용해 주세요.
Discord 私訊暫時無法送達，請確認隱私設定後重新綁定。|Discord DMs could not be delivered. Check privacy settings and reconnect.|Discord DM을 보낼 수 없습니다. 개인정보 설정을 확인하고 다시 연결해 주세요.
重新綁定 Discord|Reconnect Discord|Discord 다시 연결
綁定我的 Discord|Connect my Discord|내 Discord 연결
解除綁定|Disconnect|연결 해제
Discord 通知尚未開放|Discord notifications are not available yet|Discord 알림이 아직 제공되지 않습니다
Discord 設定暫時無法讀取，請稍後重試。|Discord settings could not be loaded. Please try again.|Discord 설정을 불러올 수 없습니다. 다시 시도해 주세요.
解除綁定只停止此瀏覽器的 Discord 推播，保留追蹤與站內提醒。|Disconnecting stops Discord alerts for this browser. Watchlist and website alerts are kept.|연결을 해제하면 이 브라우저의 Discord 알림만 중지됩니다. 관심 목록과 사이트 알림은 유지됩니다.
Discord 綁定成功，已傳送確認私訊|Discord connected. A confirmation DM was sent.|Discord가 연결되었습니다. 확인 DM을 보냈습니다.
已解除此瀏覽器的 Discord 綁定|Discord disconnected for this browser|이 브라우저의 Discord 연결을 해제했습니다
已取消 Discord 授權|Discord authorization cancelled|Discord 인증을 취소했습니다
Discord 無法傳送私訊，請允許通知伺服器的私訊後重新綁定|Discord cannot send DMs. Allow DMs from the notification server and reconnect.|Discord DM을 보낼 수 없습니다. 알림 서버의 DM을 허용하고 다시 연결하세요.
Discord 授權已過期，請重新綁定|Discord authorization expired. Please reconnect.|Discord 인증이 만료되었습니다. 다시 연결하세요.
Discord 綁定失敗，請稍後重試或確認系統設定|Discord connection failed. Try again or check the configuration.|Discord 연결에 실패했습니다. 다시 시도하거나 설정을 확인하세요.

僅保留最新 3 則通知；新增通知時，會自動刪除最舊的一則。|Only the latest 3 notifications are kept. New notifications automatically replace the oldest.|최신 알림 3개만 보관합니다. 새 알림이 오면 가장 오래된 알림이 자동 삭제됩니다.
尚無符合條件的歷史紀錄，待資料累積後即可顯示。|No matching history yet. The chart will appear as data accumulates.|조건에 맞는 기록이 아직 없습니다. 데이터가 쌓이면 차트가 표시됩니다.

預設每 20 分鐘檢查資料更新，並非每次都有新資料；價格非即時，請以頁面標示的資料時間與遊戲內刊登為準。|Updates are checked every 20 minutes by default, but new data may not be available each time. Prices are not real-time; check the displayed data timestamp and in-game listings.|기본적으로 20분마다 업데이트를 확인하지만 매번 새 데이터가 있는 것은 아닙니다. 가격은 실시간이 아니므로 표시된 데이터 시간과 게임 내 등록 정보를 확인하세요.

魔獸世界永恆拍賣行|WoW Forever Auction House|월드 오브 워크래프트 영원 경매장

篩選商品|Filter items|아이템 필터
開啟選單|Open menu|메뉴 열기
關閉選單|Close menu|메뉴 닫기
選單與設定|Menu and settings|메뉴 및 설정
篩選|Filters|필터
關閉篩選|Close filters|필터 닫기
物品品質|Item quality|아이템 품질
趨勢資料|Trend data|추세 데이터
主題分類|Quick categories|주제별 분류
查看商品|View items|아이템 보기

目前市場|Current market|현재 시장
變更伺服器類型|Change server type|서버 유형 변경
變更陣營|Change faction|진영 변경

你好，旅行者，我是 Morton，一名 React Native 手機應用開發工程師。從遊戲新創、軟體外包到現在的電商領域，一路把不同產業的需求與想法，打造成使用者每天拿在手上的產品。|Hello, traveler. I’m Morton, a React Native mobile app developer. From gaming startups and software outsourcing to my current work in e-commerce, I’ve been turning the needs and ideas of different industries into products people use every day.|안녕하세요, 여행자님. React Native 모바일 앱 개발자 Morton입니다. 게임 스타트업과 소프트웨어 외주 팀을 거쳐 현재 이커머스 분야에서, 다양한 산업의 요구와 아이디어를 사용자가 매일 손에 드는 제품으로 만들어 왔습니다.
這次回歸《魔獸世界》，除了練等、打副本，也拉著 AI 一起開工，做起拍賣場的行情工具。把零散的交易資料整理成價格走勢與提醒，讓每次買進、賣出，都多一點依據、少一點憑感覺。|Back in World of Warcraft, alongside leveling and running dungeons, I’ve teamed up with AI to build an auction market tool. It brings scattered trading data into price trends and alerts, giving every purchase and sale a little more evidence and a little less guesswork.|이번에 월드 오브 워크래프트로 복귀하면서 레벨을 올리고 던전을 도는 것 외에도, AI와 함께 경매장 시세 도구를 만들고 있습니다. 흩어진 거래 데이터를 가격 추세와 알림으로 정리해, 사고팔 때 감보다는 근거에 조금 더 의지할 수 있도록 했습니다.
寫程式是本業，研究艾澤拉斯的生意是副業。自己少當一點盤子，讓別人來吧。|Writing code is my day job; studying business in Azeroth is my side hustle. I’ll do a little less overpaying—let someone else have a turn.|코딩은 본업, 아제로스의 장사 연구는 부업입니다. 저는 조금 덜 비싸게 사고, 비싸게 사는 역할은 다른 분께 양보하겠습니다.
願風指引你的道路，也願你每次逛拍賣場，都能滿載而歸。|May the wind guide your path, and may every visit to the auction house send you home with full bags.|바람이 당신의 길을 인도하고, 경매장을 찾을 때마다 가방 가득 돌아오시길 바랍니다.
有任何意見或想法皆可私訊我|Feel free to DM me with any feedback or ideas|의견이나 아이디어가 있다면 편하게 DM을 보내 주세요

把想法寫成產品，|Build ideas into products.|아이디어를 제품으로,
把市場看得更明白。|Bring the market into focus.|시장을 더 명확하게.
我是 motogod19，React Native 手機開發工程師。走過遊戲新創、軟體外包團隊，目前在電商，把不同場景的需求與體驗，寫進使用者手上的產品。|I’m motogod19, a React Native mobile developer. From a gaming startup to a software outsourcing team and now e-commerce, I turn the needs and experiences of different industries into products people use.|React Native 모바일 개발자 motogod19입니다. 게임 스타트업과 소프트웨어 외주 팀을 거쳐 현재는 이커머스에서, 다양한 현장의 요구와 경험을 사용자의 손에 닿는 제품으로 만들고 있습니다.
這次回歸魔獸，也拉著 AI 一起開工。把拍賣資料變成行情、趨勢與提醒，讓買賣多一點判斷：自己少當盤子，也讓別人有機會當盤子。|Back in WoW, I put AI to work alongside me. Auction data becomes prices, trends and alerts, giving every trade a little more insight: overpay less ourselves, and perhaps let someone else overpay us.|와우에 복귀하면서 AI와 함께 작업을 시작했습니다. 경매장 데이터를 시세, 추세, 알림으로 바꿔 거래 판단에 도움을 줍니다. 나는 덜 비싸게 사고, 가끔은 누군가에게 더 비싸게 팔 수 있도록요.

關於我|About me|만든 사람
motogod19 的貓咪頭像|motogod19’s cat avatar|motogod19의 고양이 프로필 사진
我是 motogod19，一名 React Native 手機開發工程師。趁著 AI 浪潮，也挽起袖子試試能做些什麼。|I’m motogod19, a React Native mobile developer. With AI opening up new possibilities, I rolled up my sleeves to see what I could build.|React Native 모바일 개발자 motogod19입니다. AI가 열어 주는 가능성을 보며 저도 직접 무엇을 만들 수 있을지 도전해 봤습니다.
以前玩過魔獸世界，這次回歸，順手把拍賣資料串起來。希望大家少當一點盤子，也多一點讓別人當盤子的機會。|I used to play WoW. Coming back, I put together this auction tracker to help us overpay a little less—and perhaps find someone willing to overpay us a little more.|예전에 와우를 즐겼고, 이번에 복귀하며 경매장 데이터를 연결해 봤습니다. 여러분은 조금 덜 비싸게 사고, 가끔은 누군가에게 조금 더 비싸게 팔 수 있기를 바랍니다.
在 Threads 上追蹤 motogod19（另開分頁）|Follow motogod19 on Threads (opens in a new tab)|Threads에서 motogod19 팔로우하기 (새 탭)

重新儲存提醒|Save reminder again|알림 다시 저장
重新儲存即可再次啟用提醒|Save again to re-enable this reminder|다시 저장하면 알림이 다시 활성화됩니다
取消提醒會保留追蹤商品|Cancelling the reminder keeps the item in your watchlist|알림을 취소해도 관심 목록의 아이템은 유지됩니다

此設定已發送過通知|This reminder has already sent a notification|이 설정으로 이미 알림을 보냈습니다
你可以在下方修改提醒金額或條件。|You can edit the target price or condition below.|아래에서 알림 금액이나 조건을 수정할 수 있습니다.

此設定已發送過通知，點擊修改提醒|This reminder has sent a notification. Click to edit.|이미 알림을 보낸 설정입니다. 클릭하여 수정하세요.
已通知，點擊修改提醒|Notified. Click to edit reminder.|알림 발송됨. 클릭하여 수정하세요.

提醒條件達成時只通知一次|You are notified once when the alert condition is met|알림 조건이 충족되면 한 번만 알립니다

提醒建立時間|Reminder created at|알림 설정 생성 시간
未紀錄|Not recorded|기록 없음

指定你的金額|Set your target price|원하는 금액 설정
低於，點擊切換為高於|Below. Click to switch to above.|미만. 클릭하면 초과로 전환합니다.
高於，點擊切換為低於|Above. Click to switch to below.|초과. 클릭하면 미만으로 전환합니다.

低於時提醒|Alert below|미만일 때 알림
高於時提醒|Alert above|초과일 때 알림
低於|Less than|미만
高於|Greater than|초과
提醒價|Target price|설정 가격
已達條件|Triggered|조건 충족
已低於提醒價|Below target price|설정 가격 미만
已高於提醒價|Above target price|설정 가격 초과
現價低於提醒價|Current price is below target price|현재 가격이 설정 가격 미만입니다
現價高於提醒價|Current price is above target price|현재 가격이 설정 가격 초과입니다
請輸入有效金額|Enter a valid price|유효한 금액을 입력하세요
時提醒|to trigger an alert|일 때 알림

僅保留最新 3 則通知；新增通知時，會自動刪除最舊的一則（含示範通知）。|Only the latest 3 notifications are kept. New notifications automatically replace the oldest, including demos.|최신 알림 3개만 보관합니다. 새 알림이 오면 가장 오래된 알림이 자동 삭제되며 예시 알림도 포함됩니다.

展開通知詳情|Expand notification details|알림 세부 정보 펼치기
收合通知詳情|Collapse notification details|알림 세부 정보 접기
刪除通知|Delete notification|알림 삭제

示範建立時間|Demo created at|예시 생성 시간

未看到橫幅時，請檢查系統通知設定與勿擾模式。|If no banner appears, check system notification settings and Do Not Disturb.|배너가 표시되지 않으면 시스템 알림 설정과 방해금지 모드를 확인하세요.

系統通知|System notifications|시스템 알림
已開啟|Enabled|켜짐
未開啟|Disabled|꺼짐
切換分頁或最小化時，以系統通知提醒；網頁關閉後不會即時推播。|Receive system notifications while this page is in the background or minimized. No live push after closing the page.|탭 전환 또는 최소화 시 시스템 알림을 받습니다. 페이지를 닫으면 실시간 푸시는 제공되지 않습니다.
此環境不支援系統通知，請使用 HTTPS 或 localhost。|System notifications are unavailable here. Use HTTPS or localhost.|이 환경에서는 시스템 알림을 사용할 수 없습니다. HTTPS 또는 localhost를 사용하세요.
通知權限已被封鎖，請至瀏覽器的網站設定允許通知。|Notifications are blocked. Allow them in your browser’s site settings.|알림 권한이 차단되었습니다. 브라우저 사이트 설정에서 허용하세요.
測試系統通知|Test system notification|시스템 알림 테스트
重新計時|Restart countdown|다시 카운트다운
開啟系統通知|Enable system notifications|시스템 알림 켜기
關閉系統通知|Disable system notifications|시스템 알림 끄기
約 5 秒後發送測試通知，現在可以切換分頁或最小化。|A test notification will be sent in about 5 seconds. Switch tabs or minimize now.|약 5초 후 테스트 알림을 보냅니다. 지금 탭을 전환하거나 최소화하세요.
系統通知無法送出，請檢查瀏覽器與系統通知設定。|Could not send the system notification. Check browser and operating system notification settings.|시스템 알림을 보내지 못했습니다. 브라우저와 운영체제 알림 설정을 확인하세요.
系統通知測試|System notification test|시스템 알림 테스트
這是示範通知，並非實際到價。點擊可返回拍賣場。|This is a demo, not a real price alert. Click to return to the auction house.|실제 가격 알림이 아닌 예시입니다. 클릭하면 경매장으로 돌아갑니다.

提醒會同步儲存至系統，並以此瀏覽器的匿名身分識別；網頁開啟時會讀取站內通知。|Reminders are saved in the system and are linked to this browser’s anonymous identity. Open the website to receive in-app notifications.|알림 설정은 시스템에 저장되며 이 브라우저의 익명 식별 정보에 연결됩니다. 사이트가 열려 있을 때 사이트 내 알림을 받습니다.
系統隨行情同步判斷，網頁每分鐘讀取通知，回到頁面會立即更新。|The system evaluates reminders after market syncs. This page fetches notifications every minute and when you return.|시스템이 시세 동기화 후 조건을 확인합니다. 페이지는 매분 및 다시 돌아올 때 알림을 갱신합니다.
提醒同步或通知讀取暫時失敗，稍後會自動重試。|Reminder sync or notification retrieval failed. Retrying automatically.|알림 설정 동기화 또는 알림 조회에 실패했습니다. 자동으로 재시도합니다.

預覽通知|Preview notification|알림 미리 보기
通知預覽（示範）|Notification preview (demo)|알림 미리 보기 (예시)

本站為非官方玩家工具，未獲 Blizzard Entertainment 認可或贊助。部分遊戲資料來自 Blizzard 官方 API，遊戲相關商標與圖像權利歸其權利人所有。取得來源另參考經典版社群資料，可能與永恆版本不同。成交價格為拍賣資料推算，並非官方實際成交紀錄。|This unofficial player tool is not endorsed or sponsored by Blizzard Entertainment. Some game data comes from the official Blizzard API. Game trademarks and images belong to their respective rights holders. Acquisition sources also reference Classic community data and may differ from Forever. Sale prices are estimated from auction data and are not official records of actual transactions.|본 사이트는 Blizzard Entertainment의 승인이나 후원을 받지 않은 비공식 플레이어 도구입니다. 일부 게임 데이터는 Blizzard 공식 API에서 제공되며, 게임 관련 상표와 이미지의 권리는 각 권리자에게 있습니다. 획득 경로는 클래식 커뮤니티 자료도 참고하므로 영원 버전과 다를 수 있습니다. 거래 가격은 경매장 자료으로 추정한 값이며 공식 실제 거래 기록이 아닙니다.

目前尚未收錄此物品的取得來源。製作來源可參考下方「製作與用途」。|Acquisition sources for this item have not been recorded. See Crafting and uses below for crafting information.|이 아이템의 획득 경로가 아직 등록되지 않았습니다. 제작 정보는 아래 제작 및 용도를 참고하세요.

商人販售|Sold by vendors|상인 판매
不限量|Unlimited stock|수량 제한 없음
限量|Limited stock|한정 수량
購買需符合特定條件|Purchase requires specific conditions|구매 조건이 있습니다

永恆拍賣行|Forever Auction|영원 경매장
市場總覽|Market overview|시장 개요
拍賣場|Auction house|경매장
拍賣場/配方|Auction house/Recipes|경매장/제작법
拍賣行情|Auction prices|경매 시세
依伺服器與陣營查詢物品價格。|Browse item prices by server type and faction.|서버 유형과 진영별 아이템 가격을 확인하세요.
伺服器類型|Server type|서버 유형
陣營|Faction|진영
地區|Region|지역
語系|Language|언어
台服|Taiwan|대만
美服|Americas|아메리카
歐服|Europe|유럽
韓服|Korea|한국
美洲|Americas|아메리카
歐洲|Europe|유럽
韓國|Korea|한국
聯盟|Alliance|얼라이언스
部落|Horde|호드
中立|Neutral|중립
專家模式|Hardcore|하드코어
角色扮演|Roleplay|역할 연기
玩家對戰|PvP|플레이어 간 전투
物品搜尋|Item search|아이템 검색
搜尋中文或英文名稱|Search item names|아이템 이름 검색
最近搜尋|Recent searches|최근 검색어
尚無最近搜尋|No recent searches yet|아직 최근 검색어가 없습니다
清除紀錄|Clear history|기록 지우기
熱門搜尋|Popular searches|인기 검색어
尚無熱門搜尋|No popular searches yet|아직 인기 검색어가 없습니다
物品分類|Categories|아이템 분류
所有商品|All items|모든 아이템
拍賣中|Available|판매 중
我的追蹤|My watchlist|관심 목록
現價|Current price|현재가
現價載入中…|Loading current price…|현재 가격 불러오는 중…
點價格設提醒|Click price to set alert|가격을 눌러 알림 설정
成交均價|Average sale price|평균 거래가
最後成交|Latest sale|최근 거래
日線|Day trend|일간 추이
七日|7-day|7일
數量|Quantity|수량
物品名稱|Item name|아이템 이름
尚無資料|No data|데이터 없음
尚無日線|No daily trend|일간 추이 없음
尚未同步|Not synced|동기화 전
重新整理|Refresh|새로고침
更新中|Updating|업데이트 중
更新|Updated|업데이트
全部|All|전체
史詩|Epic|영웅
精良|Rare|희귀
優良|Uncommon|고급
普通|Common|일반
粗糙|Poor|하급
傳說|Legendary|전설
神器|Artifact|유물
傳家寶|Heirloom|계승품
紫|Epic|영웅
藍|Rare|희귀
綠|Uncommon|고급
今日日線|Today|오늘 추이
示範 11/29|Demo 11/29|예시 11/29
示範|Demo|예시
真實|Live|실제
示範歷史|Demo history|예시 기록
真實資料|Live data|실제 자료
完整趨勢圖|Full price chart|전체 가격 차트
成交價格走勢|Sale price trend|거래가 추이
價格趨勢|Price trend|가격 추이
價格單位|Price unit|가격 단위
一日均線|1-day average|1일 이동평균
七日均線|7-day average|7일 이동평균
每小時|Hourly|시간별
每日|Daily|일별
24 小時|24 hours|24시간
7 天|7 days|7일
七天|7 days|7일
區間最後均價|Last average|구간 마지막 평균가
區間最高均價|Highest average|구간 최고 평균가
區間變動|Period change|구간 변동
總數量|Total quantity|총 수량
成交數量|Sale quantity|거래 수량
均價|Average price|평균가
件| units|개
無刊登|Unavailable|등록 없음
目前無刊登|No current listings|현재 등록 없음
僅競標|Bid only|입찰만 가능
讀取中…|Loading…|불러오는 중…
讀取失敗|Failed to load|불러오기 실패
讀取市場中|Loading market|시장 불러오는 중
讀取行情中|Loading prices|가격 불러오는 중
無資料|No data|데이터 없음
目前供應|Available quantity|현재 공급량
單件買斷價|Unit buyout|개당 즉시 구매가
總買斷價|Total buyout|총 즉시 구매가
較七日均價|vs. 7-day average|7일 평균 대비
目前最低單價|Lowest unit price|현재 최저 단가
目前單件現價|Current unit price|현재 개당 가격
物品介紹|Item details|아이템 정보
物品等級|Item level|아이템 레벨
需要等級|Required level|요구 레벨
賣給 NPC|Vendor sell price|상인 판매가
製作與用途|Crafting and uses|제작 및 용도
合成材料|Reagents|제작 재료
查看材料|View reagent|재료 보기
查看物品|View item|아이템 보기
查看拍賣場|View auctions|경매장 보기
學習配方書|Recipe book|제작법 도안
每次製作|Yield|제작 수량
產物：|Result: |결과: 
可作為材料（|Used in recipes (|제작 재료 용도 (
種配方）| recipes)|개 제작법)
全部類型（|All types (|모든 유형 (
看更多|Show more|더 보기
收合|Show less|접기
取得來源|Sources|획득 경로
地區／副本|Zone / dungeon|지역 / 던전
物件取得|Object loot|오브젝트 획득
容器取得|Container loot|용기 획득
顯示更多來源|Show more sources|출처 더 보기
世界掉落|World drop|월드 드롭
怪物掉落|Creature drop|몬스터 드롭
怪物等級|Creature level|몬스터 레벨
掉落怪物（|Dropped by (|드롭 몬스터 (
種）| types)|종)
等級|Level |레벨 
（約略）| (approx.)| (대략)
到價提醒|Price alert|가격 알림
修改到價提醒|Edit price alert|가격 알림 수정
提醒條件|Alert condition|알림 조건
指定單件金額|Target unit price|목표 단가
現價低於指定金額|Price below target|목표 가격 미만
現價高於指定金額|Price above target|목표 가격 초과
儲存提醒|Save alert|알림 저장
取消提醒|Remove alert|알림 해제
取消|Cancel|취소
關閉|Close|닫기
完成|Done|완료
取消追蹤|Unfollow|관심 해제
取消追蹤與提醒|Remove watch and alert|관심 및 알림 해제
保留追蹤|Keep watching|관심 유지
設定後將自動加入我的追蹤|Saving also adds this item to your watchlist.|설정하면 관심 목록에 자동 추가됩니다.
取消提醒會保留追蹤商品。|Removing the alert keeps the item in your watchlist.|알림을 해제해도 관심 목록에는 남습니다.
設定僅儲存在這個瀏覽器，目前不會發送通知。|Saved in this browser only. Notifications are not enabled yet.|이 브라우저에만 저장됩니다. 아직 알림을 발송하지 않습니다.
此商品有啟用提醒，是否一併取消？|This item has a saved alert. Remove it too?|이 아이템에 알림이 설정되어 있습니다. 함께 해제할까요?
確認後將同時移除這個市場的追蹤與提醒設定。|This removes both the watch and the alert for this market.|이 시장의 관심 등록과 알림 설정을 함께 삭제합니다.
請輸入有效的整數金額，銀與銅需為 0–99。|Enter whole amounts; silver and copper must be 0–99.|정수를 입력하세요. 은화와 동화는 0–99여야 합니다.
無法儲存此設定，請再試一次。|Could not save. Please try again.|저장하지 못했습니다. 다시 시도하세요.
金|gold|금
銀|silver|은
銅|copper|동
市場焦點與熱門交易|Market focus and popular items|시장 주요 품목 및 인기 거래
焦點商品行情|Featured item|주요 아이템 시세
熱門交易商品|Most traded items|인기 거래 아이템
今日天價|Highest prices today|오늘의 최고가
目前刊登|Current listings|현재 경매
商品／最低直購單價|Item / lowest buyout per unit|아이템 / 최저 즉시 구매 단가
目前沒有可直購的刊登商品。|No buyout listings available.|즉시 구매 경매가 없습니다.
依目前市場各商品最低直購單價排序，並非成交價格。|Ranked by each item's lowest current buyout per unit, not sale prices.|각 아이템의 현재 최저 즉시 구매 단가 순이며 거래 가격이 아닙니다.
市場熱門商品|Trending market items|시장 인기 아이템
熱度指數|Activity score|인기도 지수
依近 24 小時估算成交活躍時數、金額與數量綜合排序，非遊戲內搜尋次數。|Ranked by estimated active trading hours, value and quantity over 24h; not in-game searches.|최근 24시간 추정 거래 활성 시간, 금액 및 수량 기준이며 게임 내 검색 횟수가 아닙니다.
近 24 小時熱門交易|Most traded in 24h|최근 24시간 인기 거래
依目前伺服器與陣營的成交數量排序。|Ranked by sale quantity in the selected market.|선택한 시장의 거래 수량 순입니다.
依拍賣資料估算成交|Sales estimated from data|경매 자료 기반 거래 추정
市場行情正在累積|Market history is building|시장 기록을 수집 중입니다
近 24 小時有成交紀錄後，這裡會呈現焦點商品與熱門排行。|Featured items and rankings appear after sales are recorded.|최근 24시간 거래가 기록되면 주요 품목과 순위가 표시됩니다.
目前尚無熱門交易紀錄。|No popular trade records yet.|아직 인기 거래 기록이 없습니다.
還沒有追蹤商品|Your watchlist is empty|관심 목록이 비어 있습니다
點選商品左側的星號，即可加入我的追蹤。|Click the star beside an item to follow it.|아이템 왼쪽의 별을 눌러 관심 목록에 추가하세요.
找不到符合條件的物品|No matching items|조건에 맞는 아이템이 없습니다
試試其他名稱、分類或品質，或切換伺服器與陣營。|Try another name, category, quality, server type or faction.|이름, 분류, 품질, 서버 유형 또는 진영을 변경해 보세요.
清除篩選|Clear filters|필터 초기화
清除搜尋|Clear search|검색 지우기
清除搜尋條件|Clear search|검색 조건 지우기
這個市場尚無拍賣資料。|No auction data for this market yet.|이 시장의 경매 데이터가 아직 없습니다.
各商品依追蹤時的市場顯示|Each item uses its saved market|각 아이템은 등록한 시장을 기준으로 표시됩니다
追蹤市場待設定|Market not assigned|시장 설정 필요
待綁定市場|Assign market|시장 연결 필요
舊追蹤未記錄市場，請確認後綁定，或移除再重新追蹤。|Older watches have no saved market. Assign one or follow the item again.|이전 관심 기록에는 시장이 없습니다. 시장을 연결하거나 다시 등록하세요.
綁定舊追蹤至目前市場|Assign older watches to this market|이전 관심 기록을 현재 시장에 연결
正在讀取各追蹤市場的行情…|Loading watched markets…|관심 시장 시세 불러오는 중…
部分追蹤市場讀取失敗，請重新整理；有快取的市場會保留上次行情。|Some watched markets failed to load. Refresh to retry; cached prices are retained.|일부 관심 시장을 불러오지 못했습니다. 새로고침하세요. 캐시된 시세는 유지됩니다.
瀏覽器無法儲存追蹤與提醒設定，這次開啟仍可使用。|Browser storage is unavailable. Settings remain for this session.|브라우저에 저장할 수 없습니다. 현재 세션에서는 사용할 수 있습니다.
來源資料|Source data|원본 데이터
紀錄時間|Recorded at|기록 시각
統計區間|Statistics period|집계 기간
該期區間|Sale period|거래 구간
總件數|Total units|총 개수
該期件數|Period units|구간 개수
成交均價 · 最近 24 小時|Average sale price · last 24 hours|평균 거래가 · 최근 24시간
最後成交 · 最近一期|Latest sale · latest period|최근 거래 · 최근 구간
最近一期成交均價|Latest period average|최근 구간 평균 거래가
尚無足夠的新資料或符合條件的成交。|Not enough new data or qualifying sales yet.|새 자료이나 조건에 맞는 거래가 부족합니다.
最新資料中目前無刊登，以下保留歷史行情。|No listings in the latest data; historical prices remain available.|최신 자료에 등록이 없으며 과거 시세는 유지됩니다.
價格與庫存請以遊戲內實際刊登為準。|Check actual in-game listings for prices and stock.|실제 가격과 재고는 게임 내 등록을 확인하세요.
非官方玩家工具，與 Blizzard Entertainment 無關。|Unofficial player tool. Not affiliated with Blizzard Entertainment.|블리자드 엔터테인먼트와 무관한 비공식 도구입니다.
推估成交非實際交易確認，最新一期不等於最後一筆成交。|Estimated sales are not confirmed transactions; the latest period is not the last individual sale.|추정 거래는 실제 거래 확인이 아니며 최근 구간이 마지막 개별 거래를 뜻하지 않습니다.
依刊登數量變化、價格與剩餘時間，可能包含撤單；不是實際成交紀錄。|Estimated from listing changes, price and remaining time; cancellations may be included.|등록 수량 변화, 가격, 잔여 시간으로 추정하며 취소된 등록이 포함될 수 있습니다.
僅顯示真實資料紀錄。連線表示前後有效價格點的變化，不代表中間時段有成交；資料不足時不顯示均線。|Live data only. Lines connect valid price points, not trades during missing periods. Averages require sufficient data.|실제 자료만 표시합니다. 선은 유효 가격점을 연결하며 빈 구간의 거래를 뜻하지 않습니다. 데이터가 충분해야 이동평균을 표시합니다.
更新失敗，目前顯示上次讀取的快取資料。可按「重新整理」重試。|Update failed. Showing cached data; refresh to retry.|업데이트 실패. 캐시된 데이터를 표시합니다. 새로고침으로 재시도하세요.
資料已超過 2 小時未更新，精確價格請以遊戲內當下價格為準。|Data is over 2 hours old. For exact prices, refer to the current in-game prices.|데이터가 2시간 이상 갱신되지 않았습니다. 정확한 가격은 현재 게임 내 가격을 기준으로 확인하세요.
目前為示範模式，價格與市場均為模擬資料。|Demo mode: prices and markets are simulated.|예시 모드: 가격과 시장은 모의 데이터입니다.
示範資料|Demo data|예시 데이터
含示範歷史|Includes demo history|예시 기록 포함
示範市場|Demo market|예시 시장
模擬|Simulated|모의
此為示範刊登資料。|These listings are simulated.|모의 경매 등록 데이터입니다.
此區間尚無成交紀錄|No sales in this period|이 구간에 거래가 없습니다
尚無符合條件的真實紀錄，請切換「示範歷史」預覽圖表。|No matching live records. Choose demo history to preview.|조건에 맞는 실제 기록이 없습니다. 예시 기록으로 미리 볼 수 있습니다.
圖表讀取失敗|Chart failed to load|차트 불러오기 실패
走勢暫時無法載入|Trend unavailable|추이를 불러올 수 없습니다
重試|Retry|재시도
重新嘗試|Try again|다시 시도
展開|Expand|펼치기
武器|Weapons|무기
單手武器|One-handed weapons|한손 무기
雙手武器|Two-handed weapons|양손 무기
遠程武器|Ranged weapons|원거리 무기
單手斧|One-handed axes|한손 도끼
雙手斧|Two-handed axes|양손 도끼
單手錘|One-handed maces|한손 둔기
雙手錘|Two-handed maces|양손 둔기
單手劍|One-handed swords|한손 도검
雙手劍|Two-handed swords|양손 도검
斧|Axes|도끼
錘|Maces|둔기
劍|Swords|도검
弓|Bows|활
槍械|Guns|총
弩|Crossbows|석궁
匕首|Daggers|단검
法杖|Staves|지팡이
魔杖|Wands|마법봉
長柄武器|Polearms|장창
拳套|Fist weapons|장착 무기
投擲武器|Thrown weapons|투척 무기
護甲|Armor|방어구
布甲|Cloth armor|천 방어구
皮甲|Leather armor|가죽 방어구
鎖甲|Mail armor|사슬 방어구
鎧甲|Plate armor|판금 방어구
盾牌|Shields|방패
其他|Other|기타
聖物|Relics|성물
頭部|Head|머리
肩部|Shoulder|어깨
胸部|Chest|가슴
腰部|Waist|허리
腿部|Legs|다리
腳部|Feet|발
手腕|Wrist|손목
手部|Hands|손
頸部|Neck|목
披風|Cloaks|망토
手指|Finger|손가락
飾品|Trinkets|장신구
副手物品|Off-hand|보조장비
襯衣|Shirts|속옷
外袍|Tabards|휘장
容器|Containers|용기
一般容器|General bags|일반 가방
材料專用包|Reagent bags|재료 가방
背包|Bags|가방
彈藥容器|Ammo containers|탄약 주머니
消耗品|Consumables|소비용품
商品／材料|Trade goods / materials|직업용품 / 재료
商品 / 材料|Trade goods / materials|직업용품 / 재료
彈藥|Ammunition|탄약
配方|Recipes|제작법
任務物品|Quest items|퀘스트 아이템
雜項|Miscellaneous|기타
未分類|Uncategorized|미분류
草藥|Herbs|약초
礦石與金屬錠|Ores and bars|광석 및 주괴
礦石和金屬錠|Ores and bars|광석 및 주괴
金屬與石頭|Metal and stone|금속 및 돌
布料|Cloth|옷감
皮革|Leather|가죽
附魔材料|Enchanting materials|마법부여 재료
元素材料|Elemental materials|원소 재료
藥水與藥劑|Potions and elixirs|물약 및 영약
寶石與珍珠|Gems and pearls|보석 및 진주
烹飪與釣魚|Cooking and fishing|요리 및 낚시
工程材料|Engineering materials|기계공학 재료
加工材料|Processed materials|가공 재료
稀有材料|Rare materials|희귀 재료
團本消耗品|Raid consumables|공격대 소비용품
PvP 消耗品|PvP consumables|PvP 소비용품
練專業材料|Profession leveling|전문기술 숙련 재료
任務繳交|Quest turn-ins|퀘스트 제출품
藥水|Potions|물약
藥劑|Elixirs|비약
任務|Quest|퀘스트
零件|Parts|부품
鍛造|Blacksmithing|대장기술
鍊金術|Alchemy|연금술
煉金術|Alchemy|연금술
裁縫|Tailoring|재봉술
製皮|Leatherworking|가죽세공
工程學|Engineering|기계공학
附魔|Enchanting|마법부여
烹飪|Cooking|요리
釣魚|Fishing|낚시
急救|First Aid|응급치료
製造材料|Crafting reagent|제작 재료
尚未收錄對應配方書；學習方式可能為訓練師、任務或其他來源。|Recipe book not recorded; it may be learned from trainers, quests or other sources.|도안이 수록되지 않았습니다. 전문가, 퀘스트 등 다른 경로로 배울 수 있습니다.
官方未提供材料明細。|Reagent details are unavailable.|공식 재료 정보가 없습니다.
官方尚未提供技能門檻。|Required skill is unavailable.|공식 요구 숙련도 정보가 없습니다.
官方未提供額外的物品說明或屬性。|No additional official item details.|추가 공식 아이템 정보가 없습니다.
製作資料暫時無法載入。|Crafting data is unavailable.|제작 정보를 불러올 수 없습니다.
來源資料尚未同步。|Source data has not been synced.|획득 경로가 동기화되지 않았습니다.
取得來源暫時無法載入。|Item sources are unavailable.|획득 경로를 불러올 수 없습니다.
目前尚未收錄此物品的怪物掉落來源，不代表不會掉落。製作來源可參考下方「製作與用途」。|No recorded creature drops; this does not mean none exist. See crafting below.|몬스터 드롭이 수록되지 않았으나 드롭하지 않는다는 뜻은 아닙니다. 아래 제작 및 용도를 확인하세요.
中文名稱待補齊|Item name unavailable|아이템 이름 없음
名稱與圖示補自官方經典版物品資料；價格來自永恆拍賣資料。|Name and icon use official Classic data; prices use Forever data.|이름과 아이콘은 공식 클래식 자료, 가격은 영원 경매 자료에서 가져옵니다.
主要導覽|Main navigation|주 탐색
商品顯示範圍|Listing scope|목록 범위
圖表粒度|Chart interval|차트 간격
物品階層分類|Item categories|아이템 계층 분류
主題分類|Quick categories|빠른 분류
主題商品|Category items|분류 아이템
物品品質篩選（可複選）|Item quality (multiple selection)|아이템 품질 (복수 선택)
商品主題篩選|Quick item filters|빠른 아이템 필터
向右捲動主題|Scroll categories right|분류 오른쪽으로 이동
向左捲動主題|Scroll categories left|분류 왼쪽으로 이동
切換淺色模式|Switch to light mode|밝은 모드로 전환
切換深色模式|Switch to dark mode|어두운 모드로 전환
上一頁|Previous page|이전 페이지
下一頁|Next page|다음 페이지
由低到高|Low to high|낮은 순
由高到低|High to low|높은 순
設定到價提醒|Set price alert|가격 알림 설정
查看成交資訊|View sale details|거래 정보 보기
查看完整趨勢|View full trend|전체 추이 보기
加入我的追蹤|Add to watchlist|관심 목록에 추가
追蹤|Follow|관심 등록
不到 1 分鐘前|Less than a minute ago|1분 미만 전
時間未知|Unknown time|시각 불명
（台北時間）| (Taipei time)| (타이베이 시간)
（台北）| (Taipei)| (타이베이)
台北時間|Taipei time|타이베이 시간
紅漲綠跌|Red up / green down|상승 빨강 / 하락 초록
單位：|Unit: |단위: 
共 0 件|0 items|0개
（示範）| (demo)| (예시)
已設定提醒，點擊修改（尚未發送通知）|Alert saved. Click to edit (notifications not enabled).|알림이 저장되었습니다. 클릭하여 수정 (알림 발송 전).
拍賣商品清單|Auction listings|경매 아이템 목록
（現價 ÷ 最近七天真實推估成交均價 − 1）× 100%；均價按推估數量加權，非七日價格漲跌幅。|(Current price / 7-day estimated sale average − 1) × 100%. Quantity-weighted; not a 7-day price change.|(현재가 / 최근 7일 추정 평균 거래가 − 1) × 100%. 수량 가중 평균이며 7일 가격 변동률이 아닙니다.
篩選用途產物類型|Filter crafted item type|제작 결과물 유형 필터
關閉物品介紹|Close item details|아이템 정보 닫기
24h 成交均價|24h average sale price|24시간 평균 거래가
24h 成交數量|24h sale quantity|24시간 거래 수량
· 紅漲綠跌|· Red up / green down|· 상승 빨강 / 하락 초록
商品／現價|Item / current price|아이템 / 현재가
關閉到價提醒|Close price alert|가격 알림 닫기
數量：|Quantity: |수량: 
關閉分類|Close categories|분류 닫기
現價相對最近七天推估成交均價的偏離|Current price vs. 7-day estimated sale average|현재가와 최근 7일 추정 평균 거래가의 차이
件 ·| units ·|개 ·
至|to|~
起標|Starting bid|시작 입찰가
中文名稱尚未取得，目前提供此物品的拍賣行情。|Localized name unavailable; auction prices are still available.|번역된 이름은 없지만 경매 시세를 확인할 수 있습니다.
關閉價格明細|Close price details|가격 상세 닫기
所選分類|Selected category|선택한 분류
裝備後綁定|Binds when equipped|착용 시 귀속
拾取後綁定|Binds when picked up|획득 시 귀속
烹飪與釣魚材料|Cooking and fishing materials|요리 및 낚시 재료
工程材料與零件|Engineering materials and parts|기계공학 재료 및 부품
稀有製作材料|Rare crafting materials|희귀 제작 재료
配方與圖樣|Recipes and patterns|제작법 및 도안
團本補給|Raid supplies|공격대 보급품
任務繳交材料|Quest turn-in materials|퀘스트 제출 재료
彈藥與投擲物|Ammunition and thrown weapons|탄약 및 투척 무기
一日／七日均線需連續 24／168 個有效小時|1-day / 7-day averages require 24 / 168 consecutive valid hours.|1일 / 7일 이동평균은 연속된 24 / 168시간의 유효 데이터가 필요합니다.
每日均價依數量加權，七日均線需連續 7 個有效日|Daily averages are quantity-weighted; a 7-day average requires 7 consecutive valid days.|일별 평균은 수량 가중치로 계산하며 7일 이동평균에는 연속 7일의 유효 데이터가 필요합니다.
；不等於實際成交。|; these are not confirmed transactions.|; 실제 거래 확인이 아닙니다.
物品歷史行情|Item price history|아이템 시세 기록
選擇圖表物品|Choose chart item|차트 아이템 선택
示範資料：2026/10/29–11/29（台北時間）。依目前價格合成，並非歷史交易或真實，不影響現價。|Demo data: 2026/10/29–11/29 (Taipei). Generated from current prices, not real historical trades; current prices are unchanged.|예시 데이터: 2026/10/29–11/29 (타이베이). 현재가 기반의 모의 기록이며 실제 과거 거래가 아니고 현재가에 영향을 주지 않습니다.
提醒金額：|Alert amount: |알림 금액: 
設定|Set|설정
提醒|alert|알림
物品介紹|Item details|아이템 정보
搜尋物品名稱（中文、英文、韓文）|Search item names (Chinese, English, Korean)|아이템 이름 검색 (중국어, 영어, 한국어)
暫時無法取得行情，請稍後重試。|Prices are temporarily unavailable. Please try again.|시세를 일시적으로 불러올 수 없습니다. 다시 시도하세요.
行情讀取超過 30 秒，請按重新嘗試。|Loading exceeded 30 seconds. Please retry.|불러오는 데 30초를 초과했습니다. 다시 시도하세요.
官方目前沒有此物品的詳細資料。|Official details for this item are unavailable.|이 아이템의 공식 상세 정보가 없습니다.
此物品由官方目錄與配方產物補足基本資料；完整物品說明尚未收錄。|Basic details come from the official catalog and recipe output; the full item tooltip is not yet available.|기본 정보는 공식 목록과 제작법 결과에서 가져왔으며, 전체 아이템 설명은 아직 제공되지 않습니다.
物品介紹暫時無法載入，請稍後重試。|Item details are temporarily unavailable. Please retry.|아이템 정보를 불러올 수 없습니다. 다시 시도하세요.
物品名稱待補齊|Item name unavailable|아이템 이름 없음
施法材料|Reagents|재료
卷軸|Scrolls|두루마리
食物和飲料|Food & Drink|음식과 음료
炸藥|Explosives|폭발물
垃圾|Junk|잡동사니
永久|Permanent|영구
書籍|Books|책
裝置|Devices|장치
繃帶|Bandages|붕대
鑰匙|Keys|열쇠
精煉藥劑|Flasks|영약
子彈|Bullets|탄환
箭|Arrows|화살
寵物|Pets|애완동물
雕像|Idols|우상
魚竿|Fishing poles|낚싯대
草藥包|Herb bags|약초 가방
材料|Reagents|재료
箭袋|Quivers|화살통
聖契|Librams|성서
靈魂碎片背包|Soul bags|영혼의 가방
彈藥袋|Ammo pouches|탄환 주머니
材料袋|Reagent bags|재료 가방
附魔包|Enchanting bags|마법부여 가방
圖騰|Totems|토템
爆炸物|Explosives|폭발물
節慶用品|Holiday items|축제용품
造型|Cosmetic|장식
商品|Trade goods|직업 용품
暫時|Temporary|임시
市場地區|Market region|시장 지역
顯示語言|Display language|표시 언어
站內到價通知|In-app price notifications|사이트 내 가격 알림
站內通知|Notifications|알림
到價提醒已達成|Price target reached|목표 가격 도달
關閉通知|Dismiss notification|알림 닫기
來源資料|Source data|원본 자료
立即檢查|Check now|지금 확인
清空|Clear|비우기
網頁開啟時每分鐘檢查，回到頁面會立即補查。|Checks every minute while the page is open, and again when you return.|페이지가 열려 있으면 매분 확인하며 돌아오면 즉시 다시 확인합니다.
以最新拍賣資料判斷，並非遊戲內即時刊登。|Based on the latest stored auction data, not live in-game listings.|게임 내 실시간 등록이 아닌 최신 저장된 경매 자료을 기준으로 합니다.
上次檢查|Last checked|마지막 확인
價格檢查暫時失敗，稍後會自動重試。|Price check failed temporarily. It will retry automatically.|가격 확인에 일시적으로 실패했습니다. 자동으로 다시 시도합니다.
部分市場資料已過期或尚無資料，暫不觸發提醒。|Some market data are stale or unavailable; alerts for them are paused.|일부 시장의 자료이 오래되었거나 없어 해당 알림을 일시 중지합니다.
提醒紀錄無法儲存，重新開啟時可能再次提示。|Notification history could not be saved; alerts may repeat after reopening.|알림 기록을 저장할 수 없어 다시 열면 알림이 반복될 수 있습니다.
尚無到價通知|No price notifications yet|아직 가격 알림이 없습니다
點擊商品現價設定到價提醒。|Click an item's current price to set an alert.|아이템의 현재가를 눌러 가격 알림을 설정하세요.
設定儲存在這個瀏覽器，網頁開啟時會檢查並顯示站內通知。|Saved in this browser. While the page is open, matching prices trigger in-app notifications.|이 브라우저에 저장되며 페이지가 열려 있을 때 조건에 맞는 가격을 사이트 내 알림으로 표시합니다.
已設定站內提醒，點擊修改|In-app alert enabled. Click to edit.|사이트 내 알림 설정됨. 클릭하여 수정하세요.
顯示經典版任務／兌換參考|Show Classic quest / exchange references|클래식 퀘스트 / 교환 참고 표시
參考資料不代表永恆目前已開放|Reference data does not confirm current Forever availability.|참고 자료는 현재 영원에서 획득 가능함을 보장하지 않습니다.
尚未確認的任務獎勵已隱藏，可開啟上方參考資料開關查看。|Unconfirmed quest rewards are hidden. Enable the reference switch above to view them.|확인되지 않은 퀘스트 보상은 숨겨져 있습니다. 위의 참고 자료 스위치를 켜서 확인하세요.
任務／兌換條件|Quest / exchange requirements|퀘스트 / 교환 조건
任務／兌換|Quest / exchange|퀘스트 / 교환
獎勵來源|Reward source|보상 획득처
格容器|bag slots|칸 가방
起可取得| onward|부터 획득 가능
多件獎勵擇一|Choose one reward|보상 중 하나 선택
查看兌換條件|View exchange requirements|교환 조건 보기
任務前置關聯|Related prerequisite quest|관련 선행 퀘스트
技能需求|Skill requirement|기술 요구 사항
另有接取條件，請以遊戲內為準|Additional requirements apply; check in game.|추가 조건은 게임 내에서 확인하세요.
數量與條件為經典版參考，實際取得請以遊戲內為準。|Quantities and requirements are Classic references; verify acquisition in game.|수량과 조건은 클래식 참고 자료이며 게임 내에서 확인하세요.
無道具需求|No item requirements|요구 아이템 없음
未收錄|Not recorded|미수록
`.trim();
export const messages:Record<string,[string,string]>=Object.fromEntries(rows.split('\n').filter(row=>row.trim().length>0).map(row=>{const [source,en,ko]=row.split('|');return [source,[en,ko]];}));
const phrases=Object.keys(messages).sort((a,b)=>b.length-a.length);
const pattern=new RegExp(phrases.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
const cache=new Map<string,string>();
export function translate(text:string,locale:Locale):string{
 if(locale==='zh-TW'||!/[\u3400-\u9fff]/.test(text))return text;
 const key=`${locale}:${text}`,cached=cache.get(key);if(cached!==undefined)return cached;
 const index=locale==='en'?0:1;
 let value=messages[text]?.[index];
 if(value===undefined){
  const patterns:[RegExp,(...args:any[])=>string][]=[
   [/^(\d+) 分鐘前$/,(_,n)=>locale==='en'?`${n} min ago`:`${n}분 전`],
   [/^(\d+) 小時前$/,(_,n)=>locale==='en'?`${n} hours ago`:`${n}시간 전`],
   [/^(\d+) 天前$/,(_,n)=>locale==='en'?`${n} days ago`:`${n}일 전`],
   [/^需要 (\d+) 個$/,(_,n)=>locale==='en'?`Requires ${n}`:`${n}개 필요`],
   [/^第 ([\d,]+)–([\d,]+) 件，共 ([\d,]+) 件$/,(_,a,b,n)=>locale==='en'?`${a}–${b} of ${n} items`:`${a}–${b} / 총 ${n}개`],
  ];
  const match=patterns.find(([regex])=>regex.test(text));
  value=match?text.replace(match[0],match[1]):text.replace(pattern,phrase=>messages[phrase]?.[index]??phrase);
  if(locale==='en')value=value.replace(/^所有/,'All ').replace(/最多\s*/g,'up to ').replace(/顯示更多怪物/g,'Show more creatures').replace(/目前/g,'Current ').replace(/點擊/g,'Click ').replace(/查看/g,'View ').replace(/返回/g,'Back to ').replace(/至/g,'to');
  else value=value.replace(/^所有/,'전체 ').replace(/最多\s*/g,'최대 ').replace(/顯示更多怪物/g,'더 많은 몬스터 보기').replace(/目前/g,'현재 ').replace(/點擊/g,'클릭 ').replace(/查看/g,'보기 ').replace(/返回/g,'돌아가기 ').replace(/至/g,'~');
 }
 if(cache.size>5000)cache.clear();cache.set(key,value);return value;
}
