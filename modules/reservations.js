const fs=require('fs');
const path=require('path');
const { Reservation }=require('./Reservable.js');

const filePath=path.join(__dirname,"Reservations.json");

function loadReservations(){
    // brak pliku = jeszcze nie ma rezerwacji
    if(!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath,"utf-8"));
}

// nazwy sali/stanowiska i wszystkiego, co się w niej znajduje
function namesInside(room){
    return [room.name, ...room.children.flatMap(namesInside)];
}



function findCollision(rooms,candidate){
    return loadReservations().find(other =>
        other.date===candidate.date &&
        // 8-10 i 10-12 się nie kolidują
        candidate.start_hour<other.end_hour &&
        candidate.end_hour>other.start_hour &&
        sharesSpace(rooms,candidate.room,other.room));
}

// zwraca kolidującą rezerwację albo null, gdy udało się zapisać
function addReservation(rooms,{ room, login, date, start_hour, end_hour }){
    const reservation=new Reservation(room,login,date,start_hour,end_hour);
    const collision=findCollision(rooms,reservation);
    if(collision) return collision;

    const all=[...loadReservations(), reservation];
    // najpierw plik tymczasowy, żeby przerwany zapis nie uszkodził danych
    fs.writeFileSync(filePath+".tmp",JSON.stringify(all,null,4));
    fs.renameSync(filePath+".tmp",filePath);
    return null;
}

module.exports={ addReservation };
