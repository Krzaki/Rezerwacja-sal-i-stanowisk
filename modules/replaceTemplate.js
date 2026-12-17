const { escapeHtml }=require('./Reservable.js');
const { toDateString }=require('./reservation.js');

// ai: claude
function replaceRoomTable(template,rooms){
    const list=`<ul>${rooms.map(room => room.to_list_item()).join("")}</ul>`;
    // funkcja jako drugi argument, żeby znaki "$" w nazwach nie były interpretowane
    return template.replace('{{ROOM_TABLE}}',() => list);
}

// ai: claude
function hourOptions(from,to){
    let output='<option value="">--</option>';
    for(let hour=from; hour<=to; hour++){
        output+=`<option value="${hour}">${hour}:00</option>`;
    }
    return output;
}

// ai: claude
// tymczasowo: formularz w miejscu {{HOURS}}
function replaceReservationForm(template,room){
    const form=`<form method="POST" action="/reservation?name=${encodeURIComponent(room.name)}">
            <p><label>Imię: <input type="text" name="login" required></label></p>
            <p><label>Data: <input type="date" name="date" min="${toDateString(new Date())}" required></label></p>
            <p><label>Od: <select name="start_hour" required>${hourOptions(room.start_hour,room.end_hour-1)}</select></label></p>
            <p><label>Do: <select name="end_hour" required>${hourOptions(room.start_hour+1,room.end_hour)}</select></label></p>
            <button type="submit">Zarezerwuj</button>
        </form>`;
    const name=escapeHtml(room.name);
    return template
        .replace('{{NAME}}',() => name)
        .replace('{{HOURS}}',() => form);
}

module.exports={ replaceRoomTable, replaceReservationForm };
