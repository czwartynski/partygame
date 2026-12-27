'use strict';
// Słowa, którymi gra komputer w państwa-miasta.
const L = {
  Państwo: 'Argentyna,Austria,Albania,Belgia,Brazylia,Bułgaria,Chiny,Chorwacja,Czechy,Dania,Dominikana,Egipt,Estonia,Ekwador,Francja,Finlandia,Filipiny,Grecja,Gruzja,Ghana,Hiszpania,Holandia,Honduras,Irlandia,Islandia,Indie,Japonia,Jamajka,Jordania,Kanada,Kuba,Kenia,Litwa,Łotwa,Luksemburg,Maroko,Meksyk,Malta,Niemcy,Norwegia,Nepal,Oman,Polska,Portugalia,Peru,Rumunia,Rosja,Rwanda,Szwecja,Słowacja,Serbia,Turcja,Tunezja,Tajlandia,Ukraina,Urugwaj,Uganda,Włochy,Węgry,Wietnam,Zambia,Zimbabwe',
  Miasto: 'Ateny,Augustów,Berlin,Białystok,Bydgoszcz,Chorzów,Częstochowa,Ciechocinek,Dublin,Dębica,Elbląg,Ełk,Florencja,Frankfurt,Gdańsk,Gdynia,Gniezno,Helsinki,Hel,Hamburg,Inowrocław,Imielin,Jelenia Góra,Jarosław,Kraków,Katowice,Kielce,Lublin,Londyn,Lizbona,Madryt,Mediolan,Malbork,Nowy Sącz,Neapol,Nysa,Opole,Olsztyn,Oslo,Poznań,Paryż,Praga,Rzeszów,Rzym,Radom,Szczecin,Sopot,Suwałki,Toruń,Tarnów,Tokio,Ustka,Ustroń,Warszawa,Wrocław,Wiedeń,Zakopane,Zamość,Zabrze',
  Zwierzę: 'antylopa,aligator,alpaka,bocian,bóbr,borsuk,chomik,czapla,cietrzew,delfin,dzik,dzięcioł,emu,flaming,foka,fretka,gepard,goryl,gołąb,hiena,hipopotam,homar,iguana,indyk,jeż,jeleń,jaszczurka,kot,koń,krokodyl,lew,lis,leniwiec,małpa,mrówka,mysz,nosorożec,nietoperz,nutria,osioł,orzeł,owca,pies,pingwin,panda,rekin,ryś,renifer,słoń,sowa,sarna,tygrys,tukan,tuńczyk,uchatka,wilk,wieloryb,wąż,zebra,zając',
  Roślina: 'agrest,arbuz,aloes,brzoza,bez,burak,chaber,cebula,cis,dąb,dynia,dalia,eukaliptus,fiołek,fasola,figowiec,groszek,grusza,goździk,hiacynt,hortensja,imbir,irys,jabłoń,jarzębina,jaśmin,kaktus,klon,konwalia,lipa,lawenda,len,mak,marchew,malina,narcyz,nagietek,niezapominajka,ogórek,orchidea,oset,paproć,pokrzywa,pomidor,róża,rumianek,rzodkiewka,stokrotka,sosna,słonecznik,tulipan,truskawka,tymianek,wierzba,wrzos,wiśnia,ziemniak,zawilec',
  Imię: 'Ania,Adam,Agata,Basia,Bartek,Beata,Celina,Cezary,Czesław,Dorota,Daniel,Darek,Ewa,Emil,Edyta,Franek,Felicja,Filip,Grzegorz,Gosia,Gabriela,Halina,Hubert,Helena,Iza,Igor,Irena,Janek,Julia,Jacek,Kasia,Krzysztof,Kuba,Leon,Lena,Lidia,Marek,Magda,Maja,Natalia,Norbert,Nina,Ola,Olek,Oliwia,Piotr,Paweł,Paulina,Robert,Renata,Rafał,Staś,Sylwia,Sebastian,Tomek,Teresa,Tadeusz,Urszula,Wojtek,Wiktoria,Wanda,Zosia,Zenon,Zuzia',
  Rzecz: 'aparat,atlas,agrafka,but,butelka,biurko,czapka,cegła,cukiernica,drabina,długopis,dywan,ekran,etui,farba,firanka,fotel,garnek,gitara,gumka,huśtawka,haczyk,hamak,igła,imbryk,jojo,jedwab,klucz,krzesło,kubek,lampa,lustro,latarka,młotek,miska,miotła,nożyczki,nóż,namiot,ołówek,okulary,obraz,piłka,parasol,plecak,rower,ręcznik,radio,stół,szafa,szklanka,telefon,talerz,torba,umywalka,wazon,widelec,wiadro,zegar,zeszyt,zapałka',
};
const key = (w) => w[0].toLowerCase().replace('ł', 'l').normalize('NFD')[0];
module.exports = {};
for (const c of Object.keys(L)) {
  const by = {};
  for (const w of L[c].split(',')) { const k = key(w); (by[k] = by[k] || []).push(w); }
  module.exports[c] = by;
}
