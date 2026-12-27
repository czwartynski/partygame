'use strict';
// Kategoria|pytanie|odpowiedź,inne formy=punkty;następna… Punkty są ułożone przez autorów gry, nie pochodzą z ankiety.
const RAW = `
Dom i rodzina|Co robisz, gdy teściowa zapowiada wizytę?|sprzątam,sprzątanie,odkurzam,myję podłogę=38;gotuję,obiad,piekę ciasto,robię jedzenie=22;uciekam,wyjeżdżam,wychodzę z domu,chowam się=16;udaję że mnie nie ma,nie otwieram,gaszę światło=12;kupuję ciasto,idę do sklepu,zakupy=7;płaczę,panikuję,modlę się=5
Dom i rodzina|Czego nigdy nie można znaleźć, gdy jest potrzebne?|kluczy,klucze=34;pilota,pilot do telewizora=22;telefonu,komórka=17;okularów,okulary=11;nożyczek,nożyczki,taśmy klejącej=9;drugiej skarpetki,skarpetki,skarpety=7
Dom i rodzina|Co Polak trzyma na balkonie?|rower,rowery=27;pranie,suszarka na pranie=24;kwiaty,doniczki,pelargonie=19;słoiki,puste słoiki,przetwory=12;choinkę,stara choinka=10;stare meble,graty,rupiecie,stara szafka=8
Dom i rodzina|Co można znaleźć w torebce mamy?|chusteczki,chusteczki higieniczne=29;portfel,pieniądze=22;szminkę,pomadka,kosmetyki=17;klucze=13;stare paragony,paragon,rachunki=11;cukierki,guma do żucia,gumy=8
Dom i rodzina|Co mówi każdy tata?|zapytaj mamy,idź do mamy=33;zgaś światło,światło się pali,kto nie zgasił światła=23;jak dorośniesz to zrozumiesz,jak będziesz starszy=14;za moich czasów,w twoim wieku=14;nie śpię tylko odpoczywam,oglądam,nie śpię=10;miło mi jestem tata,cześć głodny jestem tata=6
Dom i rodzina|Co chowa się w pudełku po ciastkach maślanych?|nici,przybory do szycia,igły,igła i nitka=52;guziki=20;ciastka,ciasteczka=11;leki,lekarstwa,tabletki=7;dokumenty,zdjęcia,listy=6;śrubki,gwoździe=4
Dom i rodzina|Co ludzie robią w niedzielę po obiedzie?|śpią,drzemka,spanie,leżą=39;idą na spacer,spacer=25;oglądają telewizję,telewizor,film=16;piją kawę,kawa i ciasto,jedzą ciasto=9;zmywają,sprzątają naczynia=6;narzekają że jutro poniedziałek,narzekają=5
Dom i rodzina|O co najczęściej kłócą się domownicy?|o pieniądze,pieniądze,kasa=30;o sprzątanie,sprzątanie,bałagan,porządek=25;o pilota,pilot,telewizor,co oglądać=17;o zmywanie,naczynia,zmywanie=13;o łazienkę,kolejka do łazienki=9;o jedzenie,kto zjadł ostatni kawałek=6
Dom i rodzina|Co się psuje zawsze tuż po gwarancji?|pralka=33;telefon,komórka,smartfon=26;telewizor=15;lodówka=11;samochód,auto=9;zmywarka=6
Dom i rodzina|Co dajemy na wesele, gdy nie mamy pomysłu?|pieniądze,koperta,kasa=47;pościel,ręczniki=16;kwiaty=13;zestaw garnków,garnki,sztućce=11;wino,alkohol,wódka=8;toster,mikser,robot kuchenny=5
Jedzenie|Co Polak kładzie na grilla?|kiełbasę,kiełbasa=41;karkówkę,karkówka=26;kaszankę,kaszanka=12;kurczaka,skrzydełka,pierś z kurczaka=9;warzywa,cukinia,papryka=7;oscypek,ser,boczek=5
Jedzenie|Co jest zawsze na polskim stole wigilijnym?|karp,ryba=31;barszcz,barszcz z uszkami,uszka=25;pierogi=19;opłatek=12;kapusta z grochem,kapusta,bigos=8;kompot z suszu,kompot=5
Jedzenie|Z czym jemy pierogi?|z mięsem,mięso=28;ruskie,z serem i ziemniakami,z ziemniakami=26;z kapustą i grzybami,kapusta,grzyby=18;z jagodami,jagody,z owocami,truskawki=13;ze śmietaną,śmietana=8;ze skwarkami,skwarki,cebulka,boczek=7
Jedzenie|Co ludzie jedzą o północy, stojąc przy lodówce?|szynkę,wędlina,kiełbasa,parówka=29;ser,żółty ser=23;ciasto,sernik=17;resztki z obiadu,obiad,kotlet=15;jogurt,serek=9;ogórki,ogórki kiszone=7
Jedzenie|Co dodajemy do rosołu?|makaron=33;marchewkę,marchew,włoszczyzna,warzywa=23;kurczaka,kura,mięso=19;natkę pietruszki,pietruszka=11;sól,pieprz,przyprawy=8;maggi,przyprawa w płynie,lubczyk=6
Jedzenie|Czego nie wolno kłaść na pizzę, choć ktoś i tak to zrobi?|ananasa,ananas=54;ketchup,keczup=16;ogórków kiszonych,ogórki,kapusta kiszona=11;ziemniaków,frytki=8;owoców,truskawki,banan=6;śledzia,ryba,sardele=5
Jedzenie|Co kisi Polak?|ogórki,ogórek=46;kapustę,kapusta=33;buraki,zakwas,barszcz=9;żurek,mąka na żur=6;cytryny,czosnek=3;urazy,żal,uczucia,złość=3
Jedzenie|Co piją ludzie rano, żeby się obudzić?|kawę,kawa=58;herbatę,herbata=17;wodę,woda=10;napój energetyczny,energetyk=7;sok,sok pomarańczowy=5;mleko,kakao=3
Jedzenie|Jakie ciasto robi babcia?|sernik=30;szarlotkę,szarlotka,jabłecznik=26;makowiec=16;drożdżowe,ciasto drożdżowe,placek drożdżowy=13;piernik,murzynek=9;babkę,babka=6
Jedzenie|Co ląduje w sałatce jarzynowej?|ziemniaki,ziemniak=22;majonez=21;marchewka,marchew=19;jajka,jajko=15;groszek,groszek konserwowy=13;ogórek,ogórki kiszone=10
Jedzenie|Czym się zajada smutki?|czekoladą,czekolada=43;lodami,lody=25;chipsami,chipsy=14;pizzą,pizza=9;ciastem,ciastka,ciasto=6;kebabem,kebab,burger=3
Zwierzęta|Które zwierzę najwięcej śpi?|kot,koty=36;leniwiec=30;koala,miś koala=17;niedźwiedź,miś=9;pies=4;mój mąż,mąż,tata,wujek=4
Zwierzęta|Jakie zwierzę można spotkać na polskiej wsi?|krowę,krowa=31;kurę,kura,kogut=24;psa,pies=15;świnię,świnia,świnka=13;konia,koń=10;kozę,koza,gęś,kaczka=7
Zwierzęta|Za czym goni pies?|za kotem,kot=40;za piłką,piłka=21;za listonoszem,listonosz=14;za patykiem,patyk,kij=11;za własnym ogonem,ogon=9;za samochodem,rowerem,auto,rower=5
Zwierzęta|Które zwierzę ma najdłuższą szyję albo coś innego bardzo długiego?|żyrafa=55;słoń,trąba słonia=18;wąż=10;struś=7;łabędź,flaming=6;mrówkojad=4
Zwierzęta|Czego boi się słoń w bajkach?|myszy,mysz=68;lwa,lew=10;węża,wąż=7;pająka,pająk=6;pszczół,pszczoły=5;wagi,dentysty,diety=4
Zwierzęta|Jakie zwierzę mieszka w polskim lesie?|dzik=25;sarna,jeleń=24;wilk=17;lis=15;zając=11;niedźwiedź,żubr,łoś=8
Zwierzęta|Co kot robi o trzeciej w nocy?|miauczy,drze się,śpiewa=30;biega po mieszkaniu,biega,goni=27;zrzuca rzeczy,zrzuca wazon,zrzuca szklankę=17;budzi mnie,skacze po mnie,siada na twarzy=13;poluje,łapie myszy=7;śpi=6
Zwierzęta|Jakiego zwierzaka chce mieć każde dziecko?|psa,pies,szczeniak=44;kota,kot,kotek=24;chomika,chomik=11;konia,kucyk,koń=9;królika,królik,świnka morska=8;dinozaura,dinozaur,smok=4
Zwierzęta|Co robi gołąb w mieście?|brudzi samochody,sra,robi kupę,kupa=42;je okruszki,je,dziobie chleb=22;grucha=13;siedzi na parapecie,siedzi na dachu=10;lata=8;zaczepia turystów,chodzi po rynku=5
Zwierzęta|Które zwierzę jest najbardziej uparte?|osioł,osiołek=61;koza,kozioł=13;kot=10;muł=7;baran=6;teściowa,żona,mąż=3
Zwierzęta|Jakie zwierzę daje człowiekowi jedzenie albo ubranie?|krowa=31;owca=25;kura=20;świnia=12;pszczoła=7;koza,jedwabnik=5
Biologia|Bez jakiej części ciała trudno zjeść zupę?|bez ręki,ręka,ręce=31;bez ust,usta,buzia=30;bez języka,język=15;bez zębów,zęby=10;bez żołądka,żołądek=8;bez głowy,głowa=6
Biologia|Co człowiek ma podwójnie?|oczy,oko=27;uszy,ucho=20;ręce,dłonie=18;nogi=15;nerki,nerka=11;płuca,podbródek,drugi podbródek=9
Biologia|Co rośnie człowiekowi przez całe życie?|włosy=39;paznokcie=30;nos=11;uszy=9;brzuch,brzuszek=7;długi,kredyt,rachunki=4
Biologia|Po czym boli brzuch?|po przejedzeniu,z przejedzenia,za dużo jedzenia=33;po czereśniach i wodzie,czereśnie,śliwki,owoce=20;po nieświeżym jedzeniu,stare jedzenie,zepsute jedzenie=17;po śmiechu,ze śmiechu=12;ze stresu,stres=10;po brzuszkach,po ćwiczeniach=8
Biologia|Co robi człowiek, gdy ma katar?|smarka,wydmuchuje nos=35;kicha=24;bierze leki,tabletki,krople do nosa=16;leży w łóżku,leży,śpi=12;pije herbatę z miodem,herbata,czosnek=8;umiera jeśli to facet,umiera,pisze testament=5
Biologia|Jaki narząd jest najważniejszy?|serce=46;mózg=35;płuca=7;wątroba=6;żołądek,brzuch=4;nerki=2
Biologia|Co jest potrzebne roślinie, żeby urosła?|woda,podlewanie=41;słońce,światło=30;ziemia,gleba=15;nawóz=7;powietrze,dwutlenek węgla=4;rozmowa,miłość,dobre słowo=3
Biologia|Co kwitnie wiosną?|tulipan,tulipany=26;krokus,krokusy=21;przebiśnieg,przebiśniegi=18;bez,lilak=13;stokrotka,żonkile,żonkil=12;miłość,alergia=10
Biologia|Co nas gryzie latem?|komar,komary=57;kleszcz,kleszcze=16;meszka,meszki=10;osa,pszczoła=8;mrówka,mrówki=6;sumienie,kac=3
Biologia|Jaki grzyb zna każdy grzybiarz?|borowik,prawdziwek=36;muchomor=20;kurka,kurki=17;podgrzybek=14;maślak=8;pieczarka,koźlarz=5
Polska|Z czego słynie Zakopane?|z gór,góry,Tatry,Giewont=33;z oscypków,oscypek=25;z Krupówek,Krupówki=17;ze skoczni,skocznia,skoki narciarskie=11;z górali,góral=8;z drogich parkingów,drożyzna,z korków=6
Polska|Co turysta przywozi znad Bałtyku?|muszelki,muszle=31;bursztyn=25;piasek w butach,piasek=16;magnes na lodówkę,magnes,pamiątkę=12;przeziębienie,katar=9;rachunek za rybę,paragon grozy,paragon=7
Polska|Co najlepiej wychodzi Polakom?|narzekanie,marudzenie=44;gotowanie,pierogi,jedzenie=17;kombinowanie,majsterkowanie=15;imprezy,wesela,picie=11;siatkówka,sport,skoki=8;gościnność=5
Polska|Jaki polski zabytek zna cały świat?|Wawel=31;kopalnia soli w Wieliczce,Wieliczka=20;zamek w Malborku,Malbork=19;Pałac Kultury=13;Sukiennice,rynek w Krakowie=9;Zamek Królewski,kolumna Zygmunta=8
Polska|Kogo z Polski znają za granicą?|Roberta Lewandowskiego,Lewandowski=37;Jana Pawła II,papieża,papież,Wojtyła=25;Lecha Wałęsę,Wałęsa=14;Chopina,Chopin=11;Kopernika,Kopernik=8;Marię Skłodowską-Curie,Skłodowska,Iga Świątek=5
Polska|Co można zobaczyć na polskim weselu?|oczepiny=24;wódkę,wódka,alkohol=22;pijanego wujka,wujek=20;disco polo,orkiestra,zespół=16;rosół=10;tort=8
Polska|Co leci w telewizji w każde święta?|Kevin sam w domu,Kevin=61;Potop=10;Znachor=9;Sami swoi=8;Shrek=7;Titanic,koncert kolęd=5
Polska|Jakie miasto w Polsce warto odwiedzić?|Kraków=33;Gdańsk=23;Wrocław=17;Warszawa=13;Zakopane=8;Toruń,Poznań=6
Polska|Co robi Polak, gdy zobaczy w sklepie promocję?|kupuje,bierze dwa,kupuje na zapas=44;sprawdza cenę,liczy czy się opłaca,porównuje=19;dzwoni do rodziny,mówi mamie=12;biegnie,przepycha się=11;ustawia się w kolejce,kolejka=9;kupuje choć nie potrzebuje=5
Polska|Jaki kolor kojarzy się z Polską?|biały,biel=38;czerwony,czerwień=37;biało-czerwony=15;żółty,bursztynowy=4;szary=4;zielony=2
Miasta i ciekawostki|Z czym kojarzy się Paryż?|z wieżą Eiffla,wieża Eiffla=52;z miłością,miłość,zakochani=16;z bagietką,bagietka,croissant,rogalik=12;z modą,moda,perfumy=9;z Luwrem,Luwr,Mona Lisa=7;z winem,ser,żaby=4
Miasta i ciekawostki|Z czym kojarzą się Włochy?|z pizzą,pizza=37;z makaronem,makaron,spaghetti=24;z Rzymem,Rzym,Koloseum=14;z kawą,kawa,espresso=10;z krzywą wieżą,Piza=9;z machaniem rękami,gestykulacja,głośno mówią=6
Miasta i ciekawostki|Co najbardziej denerwuje w dużym mieście?|korki,korek=43;brak miejsc do parkowania,parkowanie,parking=20;hałas=13;tłok,ludzie,tłum=11;smog,zanieczyszczone powietrze=8;remonty,roboty drogowe=5
Miasta i ciekawostki|Co jest w Krakowie poza smokiem?|Wawel,zamek=36;rynek,Sukiennice=22;obwarzanki,obwarzanek=14;gołębie=11;hejnał,kościół Mariacki,hejnalista=10;smog=7
Miasta i ciekawostki|Jakie miasto jest pełne wody?|Wenecja=57;Amsterdam=16;Wrocław=9;Gdańsk=8;Bydgoszcz=6;Sztokholm,Petersburg=4
Miasta i ciekawostki|Dokąd Polacy najchętniej jeżdżą na wakacje za granicę?|Chorwacja=25;Grecja=22;Turcja=18;Egipt=14;Włochy=12;Hiszpania,Bułgaria=9
Miasta i ciekawostki|Co zabiera się na wakacje, a potem nie używa?|książkę,książka=30;eleganckie ubranie,sukienka,garnitur,szpilki=22;strój do biegania,buty do biegania,hantle=16;żelazko=12;kurtkę,sweter,parasol=11;kremu z filtrem,krem=9
Miasta i ciekawostki|Co turyści fotografują bez opamiętania?|jedzenie,obiad=31;siebie,selfie=26;zabytki,zabytek,kościół=17;zachód słońca,zachód=14;morze,plaża=7;gołębie,koty=5
Miasta i ciekawostki|Jaki kraj ma najwięcej ludzi albo tak się wydaje?|Indie=38;Chiny=37;USA,Stany Zjednoczone,Ameryka=9;Rosja=7;Japonia=5;kolejka do lekarza,Wielka Brytania=4
Miasta i ciekawostki|Co robi turysta w Londynie?|ogląda Big Bena,Big Ben=30;jeździ piętrowym autobusem,autobus=22;szuka królowej,król,Buckingham=16;moknie,pada deszcz,deszcz=15;pije herbatę,herbata=10;patrzy w złą stronę na przejściu,ruch lewostronny=7
Miasta i ciekawostki|Jaki budynek jest krzywy, brzydki albo bardzo wysoki?|krzywa wieża w Pizie,Piza,krzywa wieża=43;Pałac Kultury=19;Burj Khalifa=13;wieża Eiffla=10;krzywa wieża w Toruniu,Krzywy Domek w Sopocie=8;mój blok,blok,szkoła,urząd=7
Informatyka|Co robisz, gdy komputer się zawiesi?|wyłączam i włączam,restart,resetuję=48;walę w niego,uderzam,kopię=16;ctrl alt delete=13;krzyczę,przeklinam,płaczę=11;dzwonię po informatyka,wołam syna,wołam kogoś=8;czekam=4
Informatyka|Jakie hasło mają ludzie, którzy nie lubią haseł?|123456,1234,12345=45;hasło,haslo123,password=19;imię psa,imię kota,imię dziecka=14;data urodzenia=12;qwerty=7;admin=3
Informatyka|Do czego dorośli najczęściej używają internetu?|Facebook,media społecznościowe=28;do pracy,praca,maile=20;oglądania filmów,YouTube,filmy=18;zakupów,zakupy=15;sprawdzania pogody,wiadomości,pogoda=11;szukania chorób,objawy choroby=8
Informatyka|Co podłączamy do komputera?|myszkę,mysz=32;klawiaturę,klawiatura=22;drukarkę,drukarka=16;pendrive=13;słuchawki,głośniki=10;kubek z kawą,telefon,monitor=7
Informatyka|Dlaczego drukarka nie działa?|brak tuszu,nie ma tuszu,toner=35;zacięła się kartka,papier się zaciął,zacięcie papieru=26;brak papieru,nie ma papieru=17;nie jest podłączona,kabel,brak prądu=10;bo to drukarka,bo mnie nie lubi,wyczuwa strach=8;sterowniki,sterownik=4
Informatyka|Co znaczy „kończy mi się bateria” w telefonie nastolatka?|nie chce rozmawiać,nie chce mu się gadać=36;grał cały dzień,gry,za dużo gier=21;potrzebuje ładowarki,ładowarka=19;koniec świata,tragedia,panika=13;wraca do domu,musi wracać=6;ma 40 procent,ma jeszcze połowę=5
Informatyka|Czego szukamy, gdy przyjdziemy do kogoś w gości?|hasła do wifi,wifi,internet=36;łazienki,toaleta,wc=27;ładowarki,ładowarka=13;jedzenia,jedzenie,ciasto=11;kapci,kapcie=7;kota,pies=6
Informatyka|Co najczęściej wysyła mama na telefonie?|zdjęcia,zdjęcie kota=26;serduszka,emotki,emotikony=22;czy jadłeś,czy zjadłeś,jedzenie=19;łańcuszki,łańcuszek,śmieszne obrazki=14;gdzie jesteś,kiedy wrócisz=12;ok,kropka=7
Informatyka|Kogo wołasz, gdy nie działa internet?|informatyka,informatyk=28;dzwonię do operatora,operator,infolinia=25;syna,wnuka,dziecko=21;tatę,mąż=13;sąsiada,sąsiad=8;pana Boga,Boga,mamę=5
Informatyka|Co człowiek robi, zanim przeczyta regulamin?|klika akceptuję,akceptuje,zgadza się,zaznacza=61;przewija na dół,przewija,scrolluje=18;nie czyta,nigdy nie czyta=11;ziewa,zasypia=5;szuka okularów=3;dzwoni do prawnika=2
Muzyka|Na czym można grać?|na gitarze,gitara=31;na pianinie,pianino,fortepian=20;na perkusji,bębny=14;na skrzypcach,skrzypce=13;na nerwach,nerwy=12;na flecie,flet,akordeon,trąbka=10
Muzyka|Gdzie ludzie śpiewają najgłośniej?|pod prysznicem,łazienka,prysznic=39;w samochodzie,samochód,auto=21;na weselu,wesele=15;w kościele,kościół=10;na stadionie,stadion,mecz=9;na karaoke,karaoke=6
Muzyka|Jaką piosenkę zna każdy Polak?|Sto lat=34;Mazurek Dąbrowskiego,hymn,Jeszcze Polska nie zginęła=22;Przez twe oczy zielone,oczy zielone=16;Jesteś szalona=13;Wlazł kotek na płotek=9;Ona tańczy dla mnie=6
Muzyka|Kto jest królem albo królową muzyki?|Michael Jackson=36;Elvis Presley,Elvis=21;Freddie Mercury,Queen=15;Madonna=11;Zenek Martyniuk,Zenek=11;Beyoncé,Taylor Swift,Shakira=6
Muzyka|Jaki instrument najbardziej denerwuje sąsiadów?|perkusja,bębny=43;trąbka=18;skrzypce=14;wiertarka,wiertło=11;flet,flet prosty=9;pianino,akordeon,dudy=5
Muzyka|Bez czego nie ma dobrego koncertu?|bez publiczności,publiczność,ludzie=24;bez zespołu,zespół,muzyk,wokalista=23;bez nagłośnienia,głośniki,mikrofon=20;bez muzyki,muzyka=14;bez świateł,światła=11;bez piwa,piwo=8
Muzyka|Jaki taniec znają Polacy?|polonez=24;walc=20;krakowiak=16;mazur,oberek,kujawiak=14;kaczuszki,taniec kaczuszek=14;macarena,belgijka,makarena=12
Muzyka|Przy jakiej muzyce tańczy wujek na weselu?|disco polo=60;rock and roll,rock=12;walc=9;kaczuszki=8;przy każdej,każda=7;techno=4
Muzyka|Czego ludzie używają zamiast mikrofonu?|szczotki do włosów,szczotka=34;pilota,pilot=19;łyżki,chochla,łyżka=16;butelki,butelka szamponu,szampon=14;telefonu,telefon=9;banana,ogórek,marchewka=8
Muzyka|Kto śpiewa w bajkach?|Elsa,Kraina lodu=33;Shrek i Osioł,Osioł=18;Król Lew,Simba,Timon i Pumba=17;Mała Syrenka,Ariel,syrenka=13;Bolek i Lolek,Smerfy,smerf=10;ptaszki,krasnoludki=9
Motoryzacja|Co kierowca wozi w bagażniku?|koło zapasowe,koło,zapas=30;zakupy=20;trójkąt ostrzegawczy,trójkąt,gaśnica,apteczka=18;narzędzia,lewarek=13;śmieci,graty,butelki=11;płyn do spryskiwaczy,sanki,koc=8
Motoryzacja|Co mówi kierowca do innych kierowców?|jak jedziesz,gdzie jedziesz,jak ty jeździsz=33;brzydkie słowa,przekleństwa,przeklina=24;baranie,baran,idiota,ośle=17;kto ci dał prawo jazdy,prawo jazdy=12;ruszaj,no jedź,zielone=9;dziękuję=5
Motoryzacja|Co najczęściej psuje się w starym aucie?|silnik=25;hamulce,klocki=20;akumulator=19;zawieszenie=14;rdza,wszystko rdzewieje,blacha=12;wszystko,radio,klimatyzacja=10
Motoryzacja|Co wisi na lusterku w samochodzie?|choinka zapachowa,choinka,zapach,odświeżacz=52;różaniec,krzyżyk=19;kostki,pluszowe kostki=10;maskotka,pluszak=8;płyta CD,płyta=7;medalik,święty Krzysztof=4
Motoryzacja|Jaką markę samochodu zna każdy?|Volkswagen,VW=20;BMW=20;Mercedes=19;Audi=15;Fiat,maluch=14;Ferrari,Toyota=12
Motoryzacja|Co dzieci krzyczą w samochodzie po dziesięciu minutach jazdy?|daleko jeszcze,kiedy będziemy,długo jeszcze=56;siku,chcę siku=18;jeść,głodny jestem=10;niedobrze mi,będę rzygać=8;nudzi mi się,nuda=5;on mnie bije,przestań,on mnie dotyka=3
Motoryzacja|Za co można dostać mandat?|za prędkość,za szybką jazdę,prędkość=43;za złe parkowanie,parkowanie=21;za telefon,rozmowa przez telefon=13;za brak pasów,pasy=10;za czerwone światło,przejazd na czerwonym=9;za jazdę bez biletu,brak biletu=4
Motoryzacja|Czym można jeździć bez prawa jazdy?|rowerem,rower=40;hulajnogą,hulajnoga=23;na rolkach,rolki,deskorolka=11;autobusem,tramwaj,pociąg=11;taczką,wózkiem w sklepie,wózek=8;konno,koń,traktorem=7
Motoryzacja|Co robi kierowca w korku?|słucha radia,słucha muzyki,radio=28;przeklina,denerwuje się,złości się=25;patrzy w telefon,telefon,pisze esemesy=17;trąbi=13;dłubie w nosie,dłubie=10;śpiewa,je=7
Motoryzacja|Co powie mechanik, gdy zajrzy pod maskę?|kto to panu robił,kto to tak spartaczył=38;będzie drogo,to będzie kosztować,drogo=24;uuu,ojoj,oj=15;trzeba wymienić,do wymiany=12;ciężko będzie z częściami,nie ma części=7;tego się nie opłaca naprawiać,na złom=4
Wiedza ogólna|Co dziecko chowa przed rodzicami?|złą ocenę,jedynka,sprawdzian=34;słodycze,cukierki=21;telefon=15;zepsutą rzecz,coś zepsutego,rozbity wazon=13;pamiętnik,sekret=10;niezjedzony obiad,szpinak,kanapkę=7
Wiedza ogólna|Jaki zawód chce mieć każde dziecko?|strażak=28;policjant=18;lekarz,doktor,weterynarz=17;piłkarz=14;youtuber,influencer=13;kosmonauta,astronauta,księżniczka=10
Wiedza ogólna|Co można zgubić?|klucze=26;telefon=18;portfel,pieniądze=17;głowę,głowa,rozum=13;wagę,kilogramy=13;drogę,skarpetkę,wątek=13
Wiedza ogólna|Czego nie wolno robić na egzaminie?|ściągać,ściąganie=52;rozmawiać,gadać=19;używać telefonu,telefon=13;spać=7;wychodzić=5;płakać,jeść=4
Wiedza ogólna|Kiedy człowiek udaje, że go nie ma?|gdy ktoś puka do drzwi,puka akwizytor,ksiądz po kolędzie=34;gdy dzwoni nieznany numer,dzwoni telefon=22;gdy trzeba sprzątać,sprzątanie,zmywanie=17;gdy przychodzi teściowa,goście=12;na lekcji przy tablicy,nauczyciel pyta,odpytywanie=10;gdy trzeba płacić,rachunek=5
Wiedza ogólna|Co można złapać?|katar,przeziębienie,choroba=27;piłkę,piłka=20;rybę,ryba=17;autobus,taksówka=13;złodzieja,złodziej=12;gumę,oddech,doła=11
Wiedza ogólna|Co jest okrągłe?|piłka=34;koło=18;Ziemia,planeta=16;słońce,księżyc=12;pizza,talerz=11;brzuch taty,brzuch=9
Wiedza ogólna|Co robisz, gdy ktoś opowiada słaby żart?|śmieję się z grzeczności,udaję śmiech,śmieję się=39;przewracam oczami,wzdycham=20;nic,milczę=14;opowiadam lepszy,mówię swój żart=11;wychodzę,uciekam=9;klaszczę=7
Wiedza ogólna|Na co ludzie zawsze narzekają?|na pogodę,pogoda=33;na pieniądze,na ceny,ceny,drożyzna=25;na polityków,polityka,rząd=16;na pracę,szef,praca=12;na zdrowie,choroby=8;na sąsiadów,sąsiad=6
Wiedza ogólna|Czego uczymy się dopiero w dorosłym życiu?|płacić rachunki,rachunki,podatki,pit=36;gotować,gotowanie=22;oszczędzać,oszczędzanie=14;prasować,prać,pranie=12;cierpliwości,cierpliwość=9;mówić nie,odmawiać=7
`;
const QUESTIONS = RAW.trim().split('\n').map((l) => {
  const [cat, text, ans] = l.split('|');
  return { cat, text, a: ans.split(';').map((x) => { const [w, p] = x.split('='), all = w.split(','); return { t: all[0], all, p: +p }; }) };
});
// Suchary prowadzącego między pytaniami.
const SUCHARY = `Co robi traktor u fryzjera? Warkocze.
Dlaczego komputer poszedł do lekarza? Bo złapał wirusa.
Jak nazywa się pies magika? Labrakadabrador.
Co mówi ściana do ściany? Spotkajmy się w rogu.
Dlaczego ogórek nie śpiewa? Bo jest w słoiku, a tam słaba akustyka.
Jaki jest ulubiony owoc żołnierza? Granat.
Co mówi informatyk, gdy wychodzi z restauracji? Zapisz i zamknij.
Kto jest najszybszy w kuchni? Czajnik, bo zawsze ma parę.
Dlaczego matematyka jest smutna? Bo ma dużo problemów.
Co robi elektryk na scenie? Buduje napięcie.
Dlaczego rower sam się przewraca? Bo jest dwa razy zmęczony kołowaniem.
Jaki ptak jest zawsze na czas? Kukułka z zegara.
Co mówi zero do ósemki? Ładny pasek!
Dlaczego szkielet nie poszedł na bal? Bo nie miał z kim… ani w czym.
Jak się nazywa krowa bez nóg? Mielona.
Co robią dwie skarpetki w pralce? Jedna znika.
Dlaczego kucharz trafił do aresztu? Bo ubijał pianę i bił jajka.
Która ryba ma najcieplej w łóżku? Śledź pod pierzynką.
Praca windziarza ma wzloty i upadki.
Dlaczego Bałtyk jest zimny? Bo nikt go nie przytula.
Po co blondynka, brunet i rudy idą do sklepu? Po bułki. Nie wszystko musi być dowcipem.
Moja dieta działa. Lodówka schudła już o połowę.
Ćwiczę codziennie. Najlepiej wychodzi mi rozciąganie weekendu.
Byłem dziś u okulisty. Nie widzę w tym nic śmiesznego.
Kupiłem buty od dilera. Nie wiem, co w nich było, ale cały dzień chodziłem.
Miałem opowiedzieć żart o bumerangu, ale sam do mnie wróci.
Sprzedam odkurzacz. Stoi i tylko się kurzy.
Zapisałem się do klubu spóźnialskich. Spotkanie było wczoraj.
Mój kot jest demokratą. Ja głosuję, a on decyduje.
Zegarmistrz ma ciężką pracę. Ciągle siedzi po godzinach.`.split('\n');
const BRAWO = ['No proszę, ktoś tu ogląda telewizję!', 'Brawo! Babcia byłaby dumna.', 'Jest! I to bez podpowiadania!', 'Pięknie! Proszę nie rozdawać autografów.', 'Tak! Sam bym na to nie wpadł, a mam kartkę.', 'Trafione! Orkiestra! A, nie mamy orkiestry.'];
const PUDLO = ['Oryginalnie. Bardzo oryginalnie.', 'Nie ma! Ale zapiszę to sobie na wesele.', 'Tablica mówi nie. Ja też.', 'W innym teleturnieju byłby za to puchar.', 'Odważnie! Niestety źle.', 'Rodzina udaje, że się nie zna.', 'Tego nie powiedział nikt. I słusznie.'];
// Czym strzela komputer, gdy nie wie.
const BZDURY = ['Kiełbasa', 'Wujek Zbyszek', 'Majonez', 'Skarpetka', 'Kosmici', 'Parówka', 'Bo tak', 'Kaloryfer', 'Pan Mietek', 'Bigos', 'Robot sprzątający', 'Ładowarka', 'Krasnal ogrodowy', 'Zupa z papryki', 'Trzy złote'];
const RODZINY = ['Pierogów', 'Kiszonków', 'Kapciów', 'Kotletów', 'Grzybków', 'Naleśników', 'Pasztetów', 'Bigosów', 'Ogórków', 'Kabanosów', 'Skarpetów', 'Kompotów'];
module.exports = { QUESTIONS, SUCHARY, BRAWO, PUDLO, BZDURY, RODZINY };
