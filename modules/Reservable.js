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
    // ai: claude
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
    // z pomocą ai: claude (tworzenie url)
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
// ai: claude
function escapeHtml(text){
    return String(text)
        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;");
}

module.exports={ Reservable, escapeHtml };
