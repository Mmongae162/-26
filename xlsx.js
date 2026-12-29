// Minimal XLSX package using uncompressed ZIP entries. Text is always emitted as inline strings.
function workbook(rows){
 const xml=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
 const main="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
 const link=(k,path)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+k+'" Target="'+path+'"/></Relationships>';
 let sheet='<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>';
 [12,9,8,8,22,12,11,11,11,14,24,24].forEach((w,i)=>sheet+='<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>');
 sheet+='</cols><sheetData>';
 rows.forEach((r,i)=>{
  sheet+='<row r="'+(i+1)+'">';
  r.forEach((v,j)=>{sheet+='<c r="'+String.fromCharCode(65+j)+(i+1)+'" '+(typeof v==="number"?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+xml(v)+'</t></is>')+'</c>'});
  sheet+='</row>'
 });
 sheet+='</sheetData><autoFilter ref="A1:L'+rows.length+'"/></worksheet>';
 const files={
 "[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 "_rels/.rels":link("officeDocument","xl/workbook.xml"),
 "xl/workbook.xml":'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="참가자 명단" sheetId="1" r:id="rId1"/></sheets></workbook>',
 "xl/_rels/workbook.xml.rels":link("worksheet","worksheets/sheet1.xml"),
 "xl/worksheets/sheet1.xml":sheet};
 const enc=new TextEncoder(),short=n=>[n&255,(n>>>8)&255],long=n=>[...short(n),...short(n>>>16)];
 const records=[],headers=[];let pos=0,size=0;
 for(const [name,str] of Object.entries(files)){
  const key=enc.encode(name),bytes=enc.encode('<?xml version="1.0" encoding="UTF-8"?>'+str);
  let crc=-1;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const meta=[...short(20),0,0,0,0,0,0,33,0,...long(~crc),...long(bytes.length),...long(bytes.length),...short(key.length),0,0];
  const local=Uint8Array.from([80,75,3,4,...meta,...key]);
  const hdr=Uint8Array.from([80,75,1,2,20,0,...meta,...Array(10).fill(0),...long(pos),...key]);
  records.push(local,bytes);headers.push(hdr);pos+=local.length+bytes.length;size+=hdr.length
 }
 return new Blob([...records,...headers,Uint8Array.from([80,75,5,6,0,0,0,0,...short(headers.length),...short(headers.length),...long(size),...long(pos),0,0])],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})
}
