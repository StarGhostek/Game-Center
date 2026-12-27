/* PAJEK GAMER – FAN UNIVERSE · dane strony (filmy z publicznego kanału @pajekgamer) */
window.PAJEK = (function () {
  "use strict";

  /* Filmy: id = prawdziwe ID z kanału YouTube Pajek Gamer */
  const VIDEOS = [
    { id: "1n7LhKR6naU", t: "GTA Online parkour#1", cat: "gta", dur: "9:59", views: 118 },
    { id: "RxCYh09r_CA", t: "Zapowiedź co będzie w Kładomotorowcach #4.", cat: "gta", dur: "1:57", views: 65 },
    { id: "cnBVkJW0ItM", t: "GTA Online Napady #2 Cayo Perico", cat: "gta", dur: "35:39", views: 37 },
    { id: "FqQIivcENEE", t: "Napad na Kasyno *Sposób agresywny* GTA Online napady #1", cat: "gta", dur: "31:13", views: 55 },
    { id: "UMw-7G279Ns", t: "Kładomotorowcy #3", cat: "gta", dur: "27:15", views: 55 },
    { id: "FstSSqz2Emo", t: "Kładomotorowcy #2", cat: "gta", dur: "31:56", views: 30 },
    { id: "fSOLo8jSzOE", t: "Roblox 🚩Expedition Antarctica #2 cz.0", cat: "roblox", dur: "4:50", views: 17 },
    { id: "-zXU6SjqzZw", t: "Roblox 🚩Expedition Antarctica #2 cz.4", cat: "roblox", dur: "2:07", views: 13 },
    { id: "CGK6aodpALE", t: "Roblox 🚩Expedition Antarctica #2 cz.3", cat: "roblox", dur: "8:02", views: 12 },
    { id: "_fizqBYwRlQ", t: "Roblox 🚩Expedition Antarctica #2 cz.2", cat: "roblox", dur: "6:19", views: 12 },
    { id: "QJY61LiUyaM", t: "Roblox 🚩Expedition Antarctica #2 Droga z Camp 1 do Camp 2 cz.1", cat: "roblox", dur: "4:06", views: 23 },
    { id: "1OIl94ssFGE", t: "GTA Kładomotorowcy #1", cat: "gta", dur: "31:15", views: 31 },
    { id: "UT6fPyd0-04", t: "Roblox 🚩Expedition Antarctica #1 Droga z Base Camp do Camp 1.", cat: "roblox", dur: "21:59", views: 47 },
    { id: "K5hvhbHtfYw", t: "Road to Gramby's Roblox z Tepek77 #2", cat: "roblox", dur: "16:23", views: 19 },
    { id: "f5wfsm6mlXc", t: "GTA Online z moim kolegą!", cat: "gta", dur: "29:39", views: 68 },
    { id: "ANpseCQBMk4", t: "Karambit z CS:GO z drukarki 3d", cat: "inne", dur: "1:55", views: 138 },
    { id: "bvbkbP13kM0", t: "Wyjaśnienia i pytani (krótkie)", cat: "inne", dur: "3:11", views: 23 },
    { id: "vjetGqPJVbE", t: "Przebijam barykadę policyjną autami #1", cat: "inne", dur: "13:17", views: 35 },
    { id: "aI-jOaXpL5s", t: "SFS budowa stacji startowej #1", cat: "inne", dur: "23:40", views: 34 },
    { id: "2Ic7bGdTu4A", t: "Jak zrobić ICE MACHINE w Build A Boat for treasure", cat: "roblox", dur: "2:38", views: 46 },
    { id: "rDAOw9usYWM", t: "Wyprawa w grze Road to Gramby's 👵razem z Tepkiem77", cat: "roblox", dur: "31:00", views: 30 },
    { id: "TkuyP5x9heY", t: "Minecraft challenge nie mogę dotknąć trawy bo kończe Flim (Creeperowice)", cat: "minecraft", dur: "5:44", views: 46 },
    { id: "iBW__ppTz1U", t: "Roblox Jailbreak razem z Tepkiem77", cat: "roblox", dur: "28:41", views: 61 },
    { id: "B3T1rWPuY8M", t: "Siren Head COTC w Roblox Chapter 2 Zakończenie 4", cat: "roblox", dur: "17:04", views: 75 },
    { id: "rIRB847UZos", t: "BeamNG.drive #1 (Pierwszy odcinek na kanale)", cat: "inne", dur: "9:24", views: 70 },
  ];

  const CATS = {
    gta: "GTA Online",
    roblox: "Roblox",
    minecraft: "Minecraft",
    inne: "Inne gry",
  };

  const FEATURED = ["rIRB847UZos", "ANpseCQBMk4", "UT6fPyd0-04", "1OIl94ssFGE", "TkuyP5x9heY", "2Ic7bGdTu4A"];

  /* Pajkowa Encyklopedia — pochodzenie haseł niepotwierdzone = ciekawostki fanów */
  const ENCYCLOPEDIA = [
    {
      name: "Sucie", cat: "Zwroty",
      meaning: "Charakterystyczny okrzyk Pajka — słowo, które pojawia się w zabawnych i zaskakujących momentach filmów. Jedno z najbardziej rozpoznawalnych powiedzonek społeczności.",
      example: "Gdy coś idzie nie tak: „SUCIE!” (przykład fanowski)",
      origin: "Niepotwierdzone — pochodzenie to ciekawostka fanów.",
      emoji: "🐾",
    },
    {
      name: "34", cat: "Liczby",
      meaning: "Magiczna liczba Pajkowej społeczności. Pojawia się w żartach, licznikach i wyzwaniach fanów. Nie wiadomo, czy kryje się za nią głębsza historia — i to jest w niej najfajniejsze.",
      example: "„Kliknij przycisk 34 razy, jeśli jesteś prawdziwym fanem!” (przykład fanowski)",
      origin: "Niepotwierdzone — fani dopisują własne teorie.",
      emoji: "3️⃣4️⃣",
    },
    {
      name: "Zasada", cat: "Zwroty",
      meaning: "Słowo-klucz społeczności: „zasada” Pajka, czyli niepisana reguła rządząca pajkowymi filmami i challenge'ami. Fani uwielbiają się na nią powoływać.",
      example: "„To jest zasada: najpierw akcja, potem pytania!” (przykład fanowski)",
      origin: "Niepotwierdzone — dokładne brzmienie „zasady” to fanowska ciekawostka.",
      emoji: "📜",
    },
    {
      name: "Słodki Lis", cat: "Postacie",
      meaning: "Słodki, pomarańczowy motyw liska/łapki, bliski klimatowi kanału i społeczności Pajka. Pomarańczowy kolor strony głównej fanowskiego uniwersum nie jest przypadkiem.",
      example: "„Uważaj, Słodki Lis patrzy!” (przykład fanowski)",
      origin: "Niepotwierdzone — szczegóły to fanowskie dopowiedzenia.",
      emoji: "🦊",
    },
    {
      name: "Kładomotorowcy", cat: "Serie",
      meaning: "Seria Pajka w GTA Online o quadach i motorach — „Kład” to quad. Od zapowiedzi #4 po odcinki #1–#3: szybkie maszyny, szalone trasy i dobra zabawa.",
      example: "„Dziś znowu wyruszamy Kładomotorowcami!” (przykład fanowski)",
      origin: "Potwierdzone tytułem serii na kanale: „GTA Kładomotorowcy #1”.",
      emoji: "🏍️",
    },
    {
      name: "ICE MACHINE", cat: "Roblox",
      meaning: "Słynna lodowa maszyna budowana w Build A Boat for Treasure. Film-poradnik Pajka pokazuje, jak ją zrobić — i jak się nią przejechać.",
      example: "„Budujemy ICE MACHINE jeszcze raz, tylko szybciej!” (przykład fanowski)",
      origin: "Potwierdzone filmem: „Jak zrobić ICE MACHINE w Build A Boat for treasure”.",
      emoji: "🧊",
    },
    {
      name: "Road to Gramby's", cat: "Serie",
      meaning: "Robloxowa wyprawa Pajka razem z Tepkiem77 do domku Gramby's. Dwa odcinki pełne fobii, śmiechu i uciekania przed babcią.",
      example: "„Droga do Gramby's zaczyna się teraz… obyśmy nie zgubili łapki!” (przykład fanowski)",
      origin: "Potwierdzone filmami z Tepkiem77 na kanale.",
      emoji: "👵",
    },
    {
      name: "Łapka", cat: "Symbole",
      meaning: "Łapka 🐾 to symbol społeczności Pajka — pojawia się w awatarze kanału i w całej tej stronie. Mały znak, wielka ekipa.",
      example: "„Zostaw łapkę w komentarzu!” (przykład fanowski)",
      origin: "Awatar kanału YouTube Pajek Gamer.",
      emoji: "🐾",
    },
  ];

  /* Generator losowych powiedzonek (frazy fanowskie) */
  const PHRASES = [
    "SUCIE! 🐾",
    "Widziałeś to?! SUCIE!",
    "Zasada numer 34: zawsze miej łapkę pod ręką.",
    "Słodki Lis patrzy i kibicuje!",
    "Kładomotorowcy, startujemy!",
    "ICE MACHINE działa… chyba?",
    "Nie dotykaj trawy, to challenge!",
    "Tepek77, trzymaj się!",
    "Expedition Antarctica: Base Camp, ruszamy!",
    "34 razy kliknij, zanim pomyślisz!",
    "Łapka w górę, jeśli jesteś fanem!",
    "Barykada policyjna? Przebijemy ją autami!",
  ];

  const GUIDES = [
    {
      id: "gameplay", emoji: "🎮", title: "Jak nagrywać gameplaye?",
      teaser: "Sprzęt, ustawienia i pierwsze nagranie bez stresu.",
      body: [
        "Zacznij od tego, co masz. Telefon z dobrą stabilizacją i słuchawki z mikrofonem wystarczą na pierwsze filmy — liczy się pomysł, nie sprzęt za tysiące.",
        "Na komputerze zainstaluj darmowe OBS Studio. Ustaw nagrywanie na 1080p i 30 klatek na początek; testuj dźwięk osobnym, krótkim plikiem.",
        "Nagrywaj w segmentach: każdy odcinek to kilka podejść. Nie kasuj „zepsutych” ujęć — często tam rodzą się najzabawniejsze momenty (jak udane porażki w challenge'ach).",
        "Zrób próbne nagranie gry z komentarzem i przesłuchaj je w całości. Zwróć uwagę na: głośność głosu, cięcia oddechu i miejsca, w których sam byś przewinął dalej.",
        "Zapisuj pliki z sensownymi nazwami (data + tytuł odcinka), żebyś za miesiąc nie tonął w morzu o1.mp4.",
      ],
      tip: "Pajkowy patent z warsztatu: długie serie (np. Expedition Antarctica cz.0–cz.4) rodzą się z jednego, dobrze nagranego materiału.",
    },
    {
      id: "komentarz", emoji: "🎙️", title: "Jak komentować podczas grania?",
      teaser: "Mów tak, żeby widz chciał zostać do końca.",
      body: [
        "Komentuj to, co się dzieje: „jadę do Camp 1, bo…”. Widz, który nie widzi twojego ekranu dokładnie jak ty, potrzebuje narracji.",
        "Reaguj prawdziwie. Przesadne udawanie szybko męczy — prawdziwy śmiech i zdziwienie (jak przy Siren Headzie) przyciągają lepiej niż udawana energia.",
        "Zadawaj pytania do widzów w trakcie gry: „jak myślicie, uda się?” — to buduje interakcję i komentarze.",
        "Nie mów bez przerwy o sobie. Opowiadaj o grze: cel, plan, przeszkoda, wynik. Komentarz „na żywo” to serce gameplaya.",
        "Trenuj 5 minut dziennie: nagraj krótki komentarz do losowego momentu z gry i przesłuchaj. Szybko usłyszysz, gdzie gubisz tempo.",
      ],
      tip: "Z warsztatu Pajka: luźny, koleżeński komentarz (jak w filmach z Tepkiem77) brzmi bardziej jak rozmowa niż wykład — i o to chodzi.",
    },
    {
      id: "zabawa", emoji: "😂", title: "Jak tworzyć zabawne momenty?",
      teaser: "Challenge'e, nieudane próby i współprace.",
      body: [
        "Wymyśl prostą zasadę i trzymaj się jej jak prawdziwej gry: „nie mogę dotknąć trawy” działa, bo ograniczenie wymusza kreatywne porażki.",
        "Zaplanuj momenty współpracy: gra z kolegą (jak Jailbreak czy Road to Gramby's) podwaja ilość zabawnych sytuacji.",
        "Nie bój się niepowodzeń. Film „Zakończenie 4” Siren Heada pokazuje, że finał po kilku próbach smakuje lepiej niż zwycięstwo za pierwszym razem.",
        "Montuj momenty szybko: pauzy, ładowania i chodzenie w kółko wytnij. Zostaw reakcje, zaskoczenia i puenty.",
        "Po nagraniu wypisz 3 najlepsze momenty — to one powinny trafić na miniaturkę i do opisu filmu.",
      ],
      tip: "Z warsztatu Pajka: challenge z jedną prostą zasadą (np. zakaz dotykania trawy) to przepis na cały film z samego jednego pomysłu.",
    },
    {
      id: "montaz", emoji: "✂️", title: "Jak montować filmy?",
      teaser: "Cięcia, zoomy i rytm — wystarczą darmowe programy.",
      body: [
        "Zacznij od darmowych narzędzi: CapCut (telefon/PC) lub DaVinci Resolve. Naucz się tylko: cięcia, przycinania, napisów i eksportu 1080p.",
        "Zasada rytmu: co 3–7 sekund coś się dzieje — cięcie, zoom, napis albo dźwięk. Nuda to najkrótsza droga do przewinięcia filmu.",
        "Usuwaj cisze i „yyy”. Zostaw oddech tylko tam, gdzie buduje napięcie przed puentą.",
        "Dodaj proste efekty: zoom na twarz/postać przy mocnej reakcji, strzałkę lub kółko na ważny detal, napis z tytułem odcinka serii.",
        "Muzyka: używaj bibliotek wolnych od praw autorskich (np. YouTube Audio Library) i ścisaj ją pod głos do ok. -20 dB.",
      ],
      tip: "Z warsztatu Pajka: napisy „cz.2”, „cz.3” na miniaturkach i ujęciach porządkują serię — widz od razu wie, w którym miejscu jest.",
    },
    {
      id: "montaz-pajek", emoji: "🎤", title: "Montowanie po pajkowemu",
      teaser: "Mikrofon jak z mikrofali, głośność przyciśnięta na ful i zero montażu. Prosto z OBS-a na YouTube!",
      body: [
        "Legendarny montaż Pajka trwa dokładnie zero minut. Żadnych cięć, żadnego renderowania, żadnego sprawdzania pliku — nagrywasz w OBS-ie i od razu wrzucasz na kanał. Oto święte zasady tego gatunku:",
        "Zasada 1 — Mikrofon jak z mikrofali. Idealny mikrofon brzmi, jakbyś mówił przez pudełko po pizzy stojące trzy pokoje dalej. Słuchawki z mikrofonem z promocji? Poziom premium. Mówienie w stronę monitora? Też działa. Im bardziej głos przypomina konsolę do gier z 2007 roku, tym bardziej pajkowo.",
        "Zasada 2 — Głośność przyciszyć na ful. Suwak mikrofonu ustawiamy maksymalnie w lewo, tak żeby ledwo było słychać. Widz sam sobie podkręci — to się nazywa interakcja! Bonus: filmy można oglądać o trzeciej w nocy, nie budząc całego domu.",
        "Zasada 3 — Zero montażu. Klikasz nagrywanie w OBS-ie, nagrywasz cały odcinek jednym ciągiem i od razu wrzucasz na YouTube. Sprawdzanie filmu przed publikacją to luksus. Pojawi się błąd w pierwszych sekundach? To nie błąd — to już część fabuły.",
        "Zasada 4 — Pierwsze minuty są święte. Dwie minuty ustawiania gry, chodzenia po menu i szukania przycisku „graj” to nie nuda, tylko atmosfera. Prawdziwi widzowie wiedzą, że akcja zaczyna się od piątej minuty.",
        "Zasada 5 — Miniaturka w cztery minuty. Wystarczająco szybko, żeby wyglądała dobrze, i wystarczająco wolno, żeby nie przesadzić. Ręcznie napisane „cz.2” na śniegu? Klasyka gatunku.",
        "Uwaga: powyższe zasady to żartobliwy opis surowego stylu produkcji — jeśli chcesz montować filmy normalnie i profesjonalnie, zajrzyj do poradnika „Jak montować filmy?” w tym dziale. Ale jeśli marzysz o klimacie prosto z OBS-a… wiesz, co robić. 🎚️",
      ],
      tip: "Jeśli widzowie piszą „nie słychać nic”, nie przejmuj się — poziom mistrzowski to „ledwo słychać”. Wtedy wszyscy czują, że to prawdziwy Pajek.",
    },
    {
      id: "miniaturki", emoji: "🖼️", title: "Jak tworzyć atrakcyjne miniaturki?",
      teaser: "Pierwszy lepszy obraz z neta, wrzuć do Painta i daj jakiś krzywy napis. Minuta roboty!",
      body: [
        "Oficjalna pajkowa metoda na miniaturkę zajmuje mniej niż minutę. Zapomnij o profesjonalnych programach — oto prawdziwa recepta krok po kroku:",
        "Krok 1 — Weź pierwszy lepszy obraz z neta. Screenshot z gry, jakiś mem, cokolwiek wyszukiwarka wypluje. Im bardziej losowy, tym lepiej — widz anyway zobaczy tytuł.",
        "Krok 2 — Wrzuć go do Painta. Tak, do Painta. Nie istnieje lepszy program graficzny na świecie i nie damy się przekonać inaczej.",
        "Krok 3 — Daj jakiś krzywy napis. Najlepiej myszą, jedną ręką, jak najbrzydziej się da. Proste litery to nuda. Krzywy napis to sygnatura — dlatego na miniaturkach Pajka „cz.2” wygląda jak pisane palcem po śniegu.",
        "Krok 4 — Nie sprawdzaj, jak miniaturka wygląda w małym rozmiarze. Jak jest nieczytelna, to tylko większa tajemnica dla widza.",
        "Krok 5 — Wrzuć na YouTube i gotowe. Miniaturka zrobiona w minutę, a klikają ją ludzie od lat. To się nazywa efektywność.",
        "I to wszystko. Szybciej niż zdążysz powiedzieć „SUCIE”. (Oczywiście to żartobliwy opis — prawdziwe profesjonalne miniaturki to osobna sztuka, ale kto by miał na to czas?)",
      ],
      tip: "Im krzywie napisany napis, tym bardziej rozpoznawalny. Po pewnym czasie krzywy napis to już nie błąd — to logo.",
    },
    {
      id: "tytuly", emoji: "🏷️", title: "Jak dobierać tytuły filmów?",
      teaser: "Jasno, ciekawie i z nazwą gry.",
      body: [
        "Tytuł = gra + akcja + haczyk. „Jak zrobić ICE MACHINE w Build A Boat for treasure” mówi wszystko: co, w czym i po co klikać.",
        "Numeruj serie (#1, #2, cz.1, cz.0) — widzowie wracają po kolejne części, a YouTube łączy je w playlisty.",
        "Używaj zwrotów z ciekawością: „nie mogę dotknąć trawy, bo kończę film” obiecuje stawkę i wynik.",
        "Nie upychaj wszystkiego: jeden mocny wyróżnik wygrywa z pięcioma słabymi. Długość tytułu dopasuj do telefonu (ok. 50–60 znaków na początek).",
        "Po publikacji sprawdź po 48h: klikalność miniaturek+tytułu w YouTube Studio powie ci, czy tytuł działa.",
      ],
      tip: "Z warsztatu Pajka: „Pierwszy odcinek na kanale” przy BeamNG.drive #1 to świetny haczyk dla nowych widzów.",
    },
    {
      id: "spolecznosc", emoji: "👥", title: "Jak budować własną społeczność?",
      teaser: "Serie, komentarze i konsekwencja.",
      body: [
        "Regularność bije perfekcję: zapowiedz serię i dowoź kolejne odcinki — nawet proste. Zapowiedź „co będzie w Kładomotorowcach #4” buduje oczekiwanie.",
        "Odpowiadaj na komentarze w pierwszych godzinach po publikacji. Widz, który dostał odpowiedź, wraca przy następnym filmie.",
        "Włącz widzów do decyzji: ankiety, pytania na końcu filmu, serie proszeń („co zbudować następnym razem?”).",
        "Dziękuj i wymieniaj ludzi: współprace (jak z Tepkiem77) łączą społeczności i dają świeżą energię.",
        "Dbaj o miłą atmosferę: moderuj komentarze, chwal fajne fanarty, ignoruj hejt. Społeczność rośnie tam, gdzie jest bezpiecznie i śmiesznie.",
      ],
      tip: "Z warsztatu Pajka: krótkie filmy „Wyjaśnienia i pytani” to prosty sposób, by pogadać ze społecznością bez pełnego odcinka.",
    },
    {
      id: "styl", emoji: "🌟", title: "Jak znaleźć swój charakterystyczny styl?",
      teaser: "Bądź sobą — i powtarzaj to, co działa.",
      body: [
        "Zacznij od hobby, które naprawdę lubisz. Autentyczna radość z gry słychać w głosie bardziej niż jakikolwiek filtr.",
        "Wybierz 2–3 powtarzalne elementy: sposób witania widzów, charakterystyczne powiedzonko, styl miniaturek. Powtarzalność = rozpoznawalność.",
        "Słuchaj feedbacku, ale nie kopiuj innych. Inspiracja stylem Pajka to punkt startu, a nie szablon do przepisania.",
        "Rób serie, które sam chciałbyś oglądać. ICE MACHINE, barykada policyjna, ekspedycja na Antarktydę — widać tu po prostu dobrą zabawę.",
        "Co kwartał przejrzyj swoje najlepsze filmy i zapisz, co w nich działa. Styl to suma świadomych decyzji, nie przypadek.",
      ],
      tip: "Z warsztatu Pajka: odręczne „cz.0–cz.4” na śniegu Expedition Antarctica to mały, ale bardzo pajkowy znak rozpoznawczy.",
    },
  ];

  const MERCH = [
    { id: "bluza", emoji: "🥼", img: "assets/pajek_avatar.jpg", name: "Bluza Pajek Gamer", price: "119,99 zł", desc: "Ciepła bluza z logo łapki. Kolory: pomarańcz i fiolet. W sam raz na długie wieczory z filmami Pajka.", art: "linear-gradient(135deg,#ff8c1a,#7b2ff7)", tag: "Bestseller" },
    { id: "koszulka-sucie", emoji: "👕", name: "Koszulka SUCIE!", price: "59,99 zł", desc: "Koszulka z wielkim napisem SUCIE. Dla tych, którym czasem po prostu się wyrywa.", art: "linear-gradient(135deg,#23203a,#ff8c1a)", tag: "Hit społeczności" },
    { id: "koszulka-34", emoji: "3️⃣4️⃣", name: "Koszulka „34”", price: "59,99 zł", desc: "Minimalistyczna koszulka z magiczną liczbą 34. Zero wyjaśnień — fani wiedzą.", art: "linear-gradient(135deg,#7b2ff7,#00c6ff)", tag: "Limitowana" },
    { id: "koszulka-tepek", emoji: "🎮", img: "assets/tepek77.jpg", name: "Koszulka Tepek77", price: "64,99 zł", desc: "Koszulka z Teepkiem w masce gazowej — żółte włosy, maska i to spojrzenie, które widziało już wszystko na drodze do Gramby's.", art: "linear-gradient(135deg,#7ddb3a,#1b6e3a)", tag: "Nowość" },
    { id: "kubek", emoji: "☕", img: "assets/pajek_avatar.jpg", name: "Kubek Łapka", price: "34,00 zł", desc: "Kubek w cenie 34 zł (oczywiście!). Z łapką Pajka. Idealny na kakao podczas oglądania Expedition Antarctica.", art: "linear-gradient(135deg,#ff9a3d,#ff5e8a)", tag: "34 zł!" },
    { id: "naklejki", emoji: "🐾", name: "Naklejki Łapki (zestaw)", price: "19,99 zł", desc: "Zestaw naklejek z łapką, liskiem i napisem SUCIE. Naklej na plecak, zeszyt albo laptop.", art: "linear-gradient(135deg,#2ee6a8,#7b2ff7)", tag: "Zestaw x10" },
    { id: "plakat", emoji: "🖼️", name: "Plakat Expedition Antarctica", price: "39,99 zł", desc: "Plakat inspirowany wyprawą na Antarktydę: śnieg, pingwiny i wielki napis cz.2 jak na miniaturkach.", art: "linear-gradient(135deg,#59c2ff,#ffffff)" },
    { id: "podkladka", emoji: "🖱️", name: "Podkładka pod mysz XL", price: "49,99 zł", desc: "Wielka podkładka z łapką i trasą Kładomotorowców. Mysz ślizga się jak quad po GTA.", art: "linear-gradient(135deg,#1b1035,#b06ab3)" },
    { id: "lisek", emoji: "🦊", name: "Figurka Słodki Lis", price: "89,99 zł", desc: "Kolekcjonerska figurka Słodkiego Lisa (koncept fanowski). Usiądzie obok monitora i będzie kibicować.", art: "linear-gradient(135deg,#ff8c1a,#ffd23d)", tag: "Koncept fanów" },
  ];

  const QUIZ = [
    { q: "Jak nazywa się seria Pajka w GTA Online o quadach i motorach?", opts: ["Szybcy i Wściekli", "Kładomotorowcy", "Quad Squad", "Droga za miasto"], a: 1 },
    { q: "W jakiej grze Pajek pokazuje, jak zbudować ICE MACHINE?", opts: ["Minecraft", "Build A Boat for Treasure", "Jailbreak", "BeamNG.drive"], a: 1 },
    { q: "Który film to challenge „nie mogę dotknąć trawy”?", opts: ["Minecraft challenge (Creeperowice)", "Expedition Antarctica #1", "Siren Head COTC", "Road to Gramby's #2"], a: 0 },
    { q: "Który odcinek był pierwszym filmem na kanale?", opts: ["GTA Online parkour#1", "Karambit z drukarki 3d", "BeamNG.drive #1", "SFS budowa stacji #1"], a: 2 },
    { q: "Z kim Pajek wyrusza do Gramby's?", opts: ["Z Tepkiem77", "Z Słodkim Lisem", "Samemu", "Z policją z GTA"], a: 0 },
    { q: "Dokąd prowadzi wyprawa w „Expedition Antarctica #1”?", opts: ["Z Camp 2 do domu", "Z Base Camp do Camp 1", "Na biegun południowy", "Do Gramby's"], a: 1 },
    { q: "Co Pajek wydrukował na drukarce 3D?", opts: ["Łódkę", "Karambit z CS:GO", "ICE MACHINE", "Quad"], a: 1 },
    { q: "Jaka jest magiczna liczba społeczności Pajka?", opts: ["7", "100", "34", "69"], a: 2 },
  ];

  /* Współpracownicy Pajka — info od społeczności/fanów */
  const COLLABS = [
    {
      id: "tepek77", name: "Tepek77", emoji: "🎮", img: "assets/tepek77.jpg",
      art: "linear-gradient(135deg,#ff8c1a,#ff5e8a)",
      role: "Road to Gramby's • Jailbreak",
      desc: "Stały kompan pajkowych wypraw. Razem z Pajkiem wyruszają do domku Gramby's (i wracają z niej cało… prawie) oraz grają razem w Jailbreaka. Gdy trzeba, trzyma latarkę i krzyczy razem z nim.",
      videos: ["rDAOw9usYWM", "K5hvhbHtfYw", "iBW__ppTz1U"],
    },
    {
      id: "creeper6725", name: "Creeper6725", emoji: "💚", img: "assets/creeper6725.jpg",
      art: "linear-gradient(135deg,#2ee6a8,#0f9d63)",
      role: "Cult of the Cryptids",
      desc: "Wystąpił w ekipie nagrywającej łowy na krypty w Robloxie. Czwarte zakończenie z Siren Headem zapamięta każdy widz… a on pewnie najbardziej.",
      videos: ["B3T1rWPuY8M"],
    },
    {
      id: "ocibuh", name: "ocibuh", emoji: "🚗",
      art: "linear-gradient(135deg,#59c2ff,#7b2ff7)",
      role: "Ekipa GTA Online",
      desc: "Kolega Pajka z sesji w GTA Online — wspólne jazdy po mieście, parkour i napady. Gdy Pajek woła ekipę na miasto, ocibuh jest pierwszy na serwerze.",
      videos: ["f5wfsm6mlXc"],
    },
  ];

  return { VIDEOS, CATS, FEATURED, ENCYCLOPEDIA, PHRASES, GUIDES, MERCH, QUIZ, COLLABS };
})();
