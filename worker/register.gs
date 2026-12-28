// Owner-only sync. Keep the generated pairing script private.
const server = 'SERVER_ORIGIN_VALUE/api/agi-register';
const bookId = 'SHEET_ID_VALUE';
function setupAura(){
  const sheet = auraTab_();
  DriveApp.getFolderById('FOLDER_ID_VALUE').getName();
  if(sheet.getLastRow()===0){
    sheet.getRange(1,1,1,26).setValues([INVOICE_COLUMNS.concat(['Invoice PDF'])]);
    sheet.setFrozenRows(1);
  }
  if(JSON.stringify(sheet.getRange(1,1,1,26).getValues()[0])!==JSON.stringify(INVOICE_COLUMNS.concat(['Invoice PDF'])))throw Error('Check register headers before connecting.');
  const key = Utilities.getUuid() + Utilities.getUuid();
  const token = 'ONE_TIME_TICKET';
  requestAura_('pair', {token:token, key:key});
  PropertiesService.getUserProperties().setProperty('agiBridge',key);
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='syncAura').forEach(t=>ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncAura').timeBased().everyMinutes(1).create();
  syncAura();
}
function auraTab_(){
  const book=SpreadsheetApp.openById(bookId);
  if(!book || book.getId()!==bookId)throw Error('Open the Aura Global Industries spreadsheet and choose Extensions > Apps Script.');
  const sheet=book.getSheetByName('Caps & Leather');
  if(!sheet || sheet.getSheetId()!==SHEET_TAB_VALUE)throw Error('Check the Caps & Leather tab.');
  return sheet;
}
function requestAura_(op,data){
  const res=UrlFetchApp.fetch(server,{method:'post',contentType:'application/json',payload:JSON.stringify(Object.assign({op:op,book:bookId},data)),muteHttpExceptions:true,followRedirects:false});
  if(res.getResponseCode()!==200)throw Error('Register access failed. Check setup or generate a fresh script in Invoices.');
  return JSON.parse(res.getContentText());
}
function syncAura(){
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(2000))return;
  const key=PropertiesService.getUserProperties().getProperty('agiBridge');
  try{
    const batch=requestAura_('pull',{key:key});
    if(!batch.rows.length)return;
    const sheet=auraTab_();
    if(JSON.stringify(sheet.getRange(1,1,1,25).getValues()[0])!==JSON.stringify(batch.columns))throw Error('Check the column headings.');
    if(sheet.getRange('Z1').getValue()!=='Invoice PDF')throw Error('Check the Invoice PDF column.');
    const count=sheet.getLastRow();
    const ids=count>1?sheet.getRange(2,24,count-1,1).getDisplayValues().flat():[];
    const done=[];
    for(const item of batch.rows){
      const i=ids.indexOf(item.id);
      if(i>=0&&i!==ids.lastIndexOf(item.id))throw Error('Duplicate record ID.');
      const row=i<0?sheet.getLastRow()+1:i+2;
      const file=savePdf_(item);
      const link=file.getUrl();
      const range=sheet.getRange(row,1,1,25);
      range.setNumberFormats([item.values.map(v=>typeof v==='number'?'#,##0.00':'@')]);
      range.setValues([item.values.map(v=>typeof v==='string'&&/^[\s]*[=+@'-]/.test(v)?"'"+v:v)]);
      const linked=text=>SpreadsheetApp.newRichTextValue().setText(String(text)).setLinkUrl(link).build();
      sheet.getRange(row,26).setRichTextValue(linked(link));
      sheet.getRange(row,1).setRichTextValue(linked(item.values[0]));
      SpreadsheetApp.flush();
      if(sheet.getRange(row,26).getValue()!==link)throw Error('PDF link not saved.');
      const check=range.getValues()[0];
      if(check[23]!==item.id||check[0]!==item.values[0]||check[13]!==item.values[13]||check[24]!==item.values[24])throw Error('Row did not verify.');
      done.push({id:item.id,updated:item.updated,file:file.getId()});
    }
    requestAura_('confirm',{key:key,done:done});
    for(const row of done)PropertiesService.getUserProperties().deleteProperty('pdf-'+row.id);
  }catch(e){
    if(key)try{requestAura_('error',{key:key})}catch(ignore){}
    throw e;
  }finally{lock.releaseLock()}
}
function savePdf_(item){
 const folder=DriveApp.getFolderById('FOLDER_ID_VALUE');
 if(!item.pdf)throw Error('Open the pending invoice in Records and save again to generate the PDF.');
 const name=String(item.values[0]).replace(/[^a-zA-Z0-9_-]/g,'-')+'.pdf';
 const blob=Utilities.newBlob(Utilities.base64Decode(item.pdf),'application/pdf',name);
 const cache=PropertiesService.getUserProperties();
 const key='pdf-'+item.id;
 const fileId=item.file||cache.getProperty(key);
 let file;
 if(fileId){
  file=DriveApp.getFileById(fileId);
  const parents=file.getParents();
  if(file.isTrashed()||file.getMimeType()!=='application/pdf'||!parents.hasNext()||parents.next().getId()!==folder.getId())throw Error('Check the linked invoice PDF in the original folder.');
  const res=UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(fileId)+'?uploadType=media',{method:'patch',contentType:'application/pdf',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},payload:blob.getBytes(),muteHttpExceptions:true});
  if(res.getResponseCode()!==200||JSON.parse(res.getContentText()).id!==fileId)throw Error('Drive could not update the PDF.');
  if(file.getName()!==name)file.setName(name);
 }else{
  file=folder.createFile(blob);
  cache.setProperty(key,file.getId());
 }
 return file;
}
