const http=require('http');
const fs=require('fs');
const path=require('path');
const { Reservable, escapeHtml }=require('./Reservable.js');
const { Reservation }=require('./reservation.js');
const { replaceRoomTable, replaceReservationForm }=require('./replaceTemplate.js');

const index=fs.readFileSync(path.join(__dirname,"..","public","index.html"),"utf-8");
const reservation=fs.readFileSync(path.join(__dirname,"..","public","reservation.html"),"utf-8");
const roomsPath=path.join(__dirname,"..","Rooms.json");
// ai: claude   
// czytane przy każdym żądaniu, więc zmiany w Rooms.json widać po odświeżeniu strony
function loadRooms(){
    return JSON.parse(fs.readFileSync(roomsPath,"utf-8")).map(room => Reservable.fromJSON(room));
}
// ai: claude
// szuka sali lub stanowiska po nazwie, także wśród dzieci
function findRoom(rooms,name){
    for(const room of rooms){
        if(room.name===name) return room;
        const child=findRoom(room.children,name);
        if(child) return child;
    }
}

const html={"content-type":"text/html; charset=utf-8"};

const server=http.createServer((req,res)=>{
    const { pathname, searchParams }=new URL(req.url,"http://localhost");

    try{
        if(pathname==="/index.html" || pathname==="/"){
            const page=replaceRoomTable(index,loadRooms());
            res.writeHead(200,html);
            res.end(page);
        }else if (pathname==="/reservation"){
            const rooms=loadRooms();
            const room=findRoom(rooms,searchParams.get("name"));
            if(!room){
                res.writeHead(404,html);
                res.end('<h1>Room Not Found</h1>');
            }else if(req.method==="POST"){
                handleReservation(req,res,room,rooms);
            }else{
                res.writeHead(200,html);
                res.end(replaceReservationForm(reservation,room));
            }
        }else{
            res.writeHead(404,html);
            res.end('<h1>Page Not Found</h1>');
        }
    }catch(err){
        console.error(err);
        res.writeHead(500,html);
        res.end('<h1>Server Error</h1>');
    }
});
// ai: claude
// odbiera dane z formularza i zapisuje rezerwację
function handleReservation(req,res,room,rooms){
    let body="";
    req.on("data",chunk => {
        body+=chunk;
        if(body.length>10000) req.destroy();
    });
    req.on("end",() => {
        const form=new URLSearchParams(body);
        const reservation=new Reservation(
            room.name,
            (form.get("login") || "").trim(),
            form.get("date"),
            Number(form.get("start_hour")),
            Number(form.get("end_hour"))
        );

        const error=reservation.validate(room);
        if(error){
            res.writeHead(400,html);
            res.end(`<h1>${error}</h1>`);
            return;
        }

        try{
            const collision=reservation.save(rooms);
            if(collision){
                res.writeHead(409,html);
                res.end(`<h1>Termin zajęty</h1><p>Koliduje z rezerwacją: ${escapeHtml(collision.room)}, ${collision.start_hour}:00-${collision.end_hour}:00.</p><a href="/">Wróć do listy</a>`);
                return;
            }
            res.writeHead(200,html);
            res.end('<h1>Rezerwacja zapisana</h1><a href="/">Wróć do listy</a>');
        }catch(err){
            console.error(err);
            res.writeHead(500,html);
            res.end('<h1>Server Error</h1>');
        }
    });
}

// Start Server
const port=process.env.PORT || 5000;
server.listen(port,()=>{
    console.log(`Server is running on http://localhost:${port}`);
});
