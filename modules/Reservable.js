const fs=require('fs');
const path=require('path');

// klasa dla obiektów, które można zarezerwować
class Reservable{
    constructor(name,start_hour,end_hour,children=[]){
        if(start_hour>=end_hour){
            throw new RangeError(`Invalid hours for "${name}": start_hour (${start_hour}) must be less than end_hour (${end_hour}).`);
        }
        this.name=name;
        this.start_hour=start_hour;
        this.end_hour=end_hour;
        this.children=children;
    }

    // zamienia zwykły obiekt z JSON-a (razem z dziećmi) na Reservable
    static fromJSON(data){
        const children=(data.children || []).map(child => Reservable.fromJSON(child));
        return new Reservable(data.name,data.start_hour,data.end_hour,children);
    }

    toJSON(){
        return{
            name : this.name,
            start_hour : this.start_hour,
            end_hour : this.end_hour,
            children : this.children
        };
    }

    to_list_item(){
        let output=`<li><a href="/reservation?name=${encodeURIComponent(this.name)}">${escapeHtml(this.name)}</a>`;
        if (this.children.length>0){
            output+="<ul>";
            this.children.forEach(child => {
                output+=child.to_list_item();
            });
            output+="</ul>";
        }
        output+="</li>";
        return output;
    }
}

class Reservation{
    static filePath=path.join(__dirname,"Reservations.json");

    constructor(room,login,date,start_hour,end_hour){
        this.room=room;
        this.login=login;
        this.date=date;
        this.start_hour=start_hour;
        this.end_hour=end_hour;
    }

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

    static loadAll(){
        // brak pliku = jeszcze nie ma rezerwacji
        if(!fs.existsSync(Reservation.filePath)) return [];
        return JSON.parse(fs.readFileSync(Reservation.filePath,"utf-8"))
            .map(r => new Reservation(r.room,r.login,r.date,r.start_hour,r.end_hour));
    }

    // nazwy sali/stanowiska i wszystkiego, co się w niej znajduje
    static namesInside(room){
        return [room.name, ...room.children.flatMap(child => Reservation.namesInside(child))];
    }

    // konflikt: ten sam obiekt, jego część albo całość, w której się znajduje
    static sharesSpace(rooms,first,second){
        return rooms.some(room =>
            (room.name===first && Reservation.namesInside(room).includes(second)) ||
            (room.name===second && Reservation.namesInside(room).includes(first)) ||
            Reservation.sharesSpace(room.children,first,second));
    }

    collidesWith(other,rooms){
        // 8-10 i 10-12 się nie kolidują
        return this.date===other.date &&
            this.start_hour<other.end_hour &&
            this.end_hour>other.start_hour &&
            Reservation.sharesSpace(rooms,this.room,other.room);
    }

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

// data w czasie lokalnym serwera jako RRRR-MM-DD (toISOString dałby datę UTC)
function toDateString(date){
    const month=String(date.getMonth()+1).padStart(2,"0");
    const day=String(date.getDate()).padStart(2,"0");
    return `${date.getFullYear()}-${month}-${day}`;
}

function escapeHtml(text){
    return String(text)
        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;");
}

module.exports={ Reservable, Reservation, escapeHtml, toDateString };
