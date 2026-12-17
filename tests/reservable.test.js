// ai: claude


const test=require('node:test');
const assert=require('node:assert');
const fs=require('fs');
const os=require('os');
const path=require('path');
const { Reservable, escapeHtml }=require('../modules/Reservable.js');
const { Reservation, toDateString }=require('../modules/reservation.js');

// testy zapisują do pliku tymczasowego, nie do prawdziwych rezerwacji
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"rez-"));
Reservation.filePath=path.join(dir,"Reservations.json");
test.beforeEach(() => fs.rmSync(Reservation.filePath,{ force:true }));
test.after(() => fs.rmSync(dir,{ recursive:true, force:true }));

const rooms=[
    Reservable.fromJSON({ name:"Sala 101", start_hour:8, end_hour:18, children:[
        { name:"S1", start_hour:8, end_hour:18 },
        { name:"S2", start_hour:8, end_hour:18 }
    ]}),
    new Reservable("Sala 102",8,18)
];
const make=(room,start,end,date="2099-01-01") => new Reservation(room,"jan",date,start,end);

test("Reservable odrzuca złe godziny",() => {
    assert.throws(() => new Reservable("x",10,10),RangeError);
    assert.throws(() => new Reservable("x",12,10),RangeError);
});

test("fromJSON i toJSON zachowują dzieci",() => {
    assert.ok(rooms[0].children[0] instanceof Reservable);
    const json=JSON.parse(JSON.stringify(rooms[0]));
    assert.strictEqual(json.children[1].name,"S2");
});

test("to_list_item tworzy listę z linkami",() => {
    const html=rooms[0].to_list_item();
    assert.match(html,/href="\/reservation\?name=Sala%20101"/);
    assert.match(html,/<ul><li>/);
});

test("escapeHtml i toDateString",() => {
    assert.strictEqual(escapeHtml('<a "&">'),"&lt;a &quot;&amp;&quot;&gt;");
    assert.strictEqual(toDateString(new Date(2026,0,5)),"2026-01-05");
});

test("validate",() => {
    assert.strictEqual(make("Sala 102",8,18).validate(rooms[1]),null);
    for(const [start,end] of [[7,9],[17,19],[11,11],[12,10],[9.5,11]]){
        assert.ok(make("Sala 102",start,end).validate(rooms[1]),`${start}-${end}`);
    }
    assert.ok(make("Sala 102",9,10,"2020-01-01").validate(rooms[1]));
    assert.ok(make("Sala 102",9,10,"abc").validate(rooms[1]));
});

test("collidesWith",() => {
    const base=make("S1",9,11);
    const hits=other => other.collidesWith(base,rooms);
    assert.strictEqual(hits(make("S1",10,12)),true);
    assert.strictEqual(hits(make("Sala 101",10,12)),true);
    assert.strictEqual(hits(make("S1",11,12)),false);
    assert.strictEqual(hits(make("S2",9,11)),false);
    assert.strictEqual(hits(make("Sala 102",9,11)),false);
    assert.strictEqual(hits(make("S1",9,11,"2099-01-02")),false);
});

test("save i loadAll",() => {
    assert.deepStrictEqual(Reservation.loadAll(),[]);
    assert.strictEqual(make("S1",9,11).save(rooms),null);
    assert.strictEqual(make("S1",10,12).save(rooms).start_hour,9);
    assert.strictEqual(Reservation.loadAll().length,1);
});
