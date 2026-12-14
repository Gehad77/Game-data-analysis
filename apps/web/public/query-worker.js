// Each run gets a disposable in-memory database containing only the visible extracts.
importScripts('./sql-asm.js')
self.onmessage=async ({data:{tables,sql}})=>{
 try{
  const SQL=await initSqlJs()
  const db=new SQL.Database()
  for(const [name,rows] of Object.entries(tables)){
   const columns=Object.keys(rows[0])
   db.run('CREATE TABLE '+name+' ('+columns.map(c=>c+(typeof rows[0][c]==='number'?' INTEGER':' TEXT')).join(',')+')')
   for(const row of rows)db.run('INSERT INTO '+name+' VALUES ('+columns.map(()=>'?').join(',')+')',columns.map(c=>row[c]))
  }
  db.run('PRAGMA query_only=ON')
  if(!/^\s*(SELECT|WITH)\b/i.test(sql))throw Error('SELECT / WITH')
  const stmt=db.prepare('SELECT * FROM ('+sql.trim().replace(/;$/,'')+'\n) LIMIT 101')
  const columns=stmt.getColumnNames()
  const rows=[]
  while(stmt.step())rows.push(stmt.get().map(v=>String(v??'—').slice(0,250)))
  postMessage({columns,rows:rows.slice(0,100),limited:rows.length>100})
 }catch(e){postMessage({error:String(e)})}
}
