const fs=require('fs');
const path=require('path');

class Reservation{
    static filePath=path.join(__dirname,"Reservations.json");

    constructor(room,login,date,start_hour,end_hour){
        this.room=room;
        this.login=login;
        this.date=date;
        this.start_hour=start_hour;
        this.end_hour=end_hour;
    }
    // ai: claude
    // zwraca komunikat błędu albo null, gdy dane są poprawne
    validate(room){
        const { login, date, start_hour:start, end_hour:end }=this;
        const validHours=Number.isInteger(start) && Number.isInteger(end) &&
            start>=room.start_hour && end<=room.end_hour && start<end;

        if(!login || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !validHours){
            return "Nieprawidłowe dane";
        }
        const now=new Date();
        const today=toDateString(now);
        if(date<today || (date===today && start<=now.getHours())){
            return "Nie można rezerwować terminu z przeszłości";
        }
        return null;
    }
    // ai: claude
    // zwraca wszystkie rezerwacje z pliku, tworząc obiekty Reservation
    static loadAll(){
        // brak pliku = jeszcze nie ma rezerwacji
        if(!fs.existsSync(Reservation.filePath)) return [];
        return JSON.parse(fs.readFileSync(Reservation.filePath,"utf-8"))
            .map(r => new Reservation(r.room,r.login,r.date,r.start_hour,r.end_hour));
    }
    // ai: claude
    // nazwy sali/stanowiska i wszystkiego, co się w niej znajduje
    static namesInside(room){
        return [room.name, ...room.children.flatMap(child => Reservation.namesInside(child))];
    }
    // ai: claude
    // konflikt: ten sam obiekt, jego część albo całość, w której się znajduje
    static sharesSpace(rooms,first,second){
        return rooms.some(room =>
            (room.name===first && Reservation.namesInside(room).includes(second)) ||
            (room.name===second && Reservation.namesInside(room).includes(first)) ||
            Reservation.sharesSpace(room.children,first,second));
    }
    // ai: claude
    collidesWith(other,rooms){
        // 8-10 i 10-12 się nie kolidują
        return this.date===other.date &&
            this.start_hour<other.end_hour &&
            this.end_hour>other.start_hour &&
            Reservation.sharesSpace(rooms,this.room,other.room);
    }
    // ai: claude
    // zwraca kolidującą rezerwację albo null, gdy udało się zapisać
    save(rooms){
        const all=Reservation.loadAll();
        const collision=all.find(other => this.collidesWith(other,rooms));
        if(collision) return collision;

        all.push(this);
        // najpierw plik tymczasowy, żeby przerwany zapis nie uszkodził danych
        fs.writeFileSync(Reservation.filePath+".tmp",JSON.stringify(all,null,4));
        fs.renameSync(Reservation.filePath+".tmp",Reservation.filePath);
        return null;
    }
}
// ai: claude
// data w czasie lokalnym serwera jako RRRR-MM-DD (toISOString dałby datę UTC)
function toDateString(date){
    const month=String(date.getMonth()+1).padStart(2,"0");
    const day=String(date.getDate()).padStart(2,"0");
    return `${date.getFullYear()}-${month}-${day}`;
}

module.exports={ Reservation, toDateString };
