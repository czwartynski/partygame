'use strict';
// Hasła do kalamburów: rzeczy, które da się narysować i zgadnie je dziecko.
module.exports = `
kot,pies,koń,krowa,świnia,owca,kura,kaczka,królik,mysz,lis,wilk,niedźwiedź,jeż,wiewiórka,żaba,żółw,wąż,krokodyl,lew,tygrys,słoń,żyrafa,zebra,małpa,wielbłąd,kangur,pingwin,wieloryb,delfin,rekin,ośmiornica,krab,ryba,motyl,pszczoła,mrówka,pająk,biedronka,ślimak,sowa,bocian,paw,nietoperz,dinozaur,smok,jednorożec,
dom,zamek,most,wieża,namiot,latarnia morska,wiatrak,igloo,piramida,kościół,szkoła,fontanna,płot,schody,drabina,okno,drzwi,komin,
samochód,rower,pociąg,samolot,helikopter,statek,łódka,rakieta,balon,traktor,autobus,hulajnoga,motocykl,karetka,sanki,deskorolka,tramwaj,
jabłko,banan,gruszka,truskawka,wiśnia,arbuz,ananas,cytryna,marchewka,cebula,pomidor,kukurydza,grzyb,pizza,hamburger,lody,tort,chleb,ser,jajko,pierogi,naleśnik,pączek,lizak,zupa,herbata,parówka,winogrona,
słońce,księżyc,gwiazda,chmura,deszcz,śnieg,tęcza,burza,wulkan,góry,morze,wyspa,las,drzewo,kwiat,róża,kaktus,choinka,liść,ognisko,bałwan,plaża,wodospad,jaskinia,
krzesło,stół,łóżko,lampa,telewizor,telefon,zegar,budzik,parasol,okulary,kapelusz,but,skarpetka,rękawiczka,szalik,sukienka,spodnie,korona,plecak,walizka,klucz,kłódka,młotek,nożyczki,ołówek,książka,świeca,miotła,odkurzacz,wiadro,garnek,widelec,łyżka,nóż,kubek,butelka,szczoteczka do zębów,grzebień,lustro,prezent,piłka,latawiec,huśtawka,zjeżdżalnia,gitara,bęben,trąbka,fortepian,kostka do gry,puzzle,miś,robot,magnes,żarówka,mapa,kotwica,koszyk,poduszka,wanna,prysznic,
strażak,lekarz,policjant,kucharz,pirat,rycerz,królowa,klaun,astronauta,czarownica,duch,piłkarz,nurek,rolnik,malarz,mumia,syrenka,krasnoludek,Święty Mikołaj,
serce,oko,ucho,nos,ręka,stopa,ząb,wąsy,broda,uśmiech,flaga,skarb,bańki mydlane,wata cukrowa,kąpiel,spanie,pływanie,wędkowanie,urodziny,kino,basen,plac zabaw`.split(',').map((s) => s.trim()).filter(Boolean);
