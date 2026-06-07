const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(ns, functionName, paramName, kunnr) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="${ns}">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${functionName}>
      <${paramName}>${kunnr}</${paramName}>
    </urn:${functionName}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function callSap(path, ns, functionName, paramName, kunnr) {
  return new Promise((resolve) => {
    const envelope = buildEnvelope(ns, functionName, paramName, kunnr);
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': `"${ns}:${functionName}"`,
        'Authorization': `Basic ${auth}`,
        'Content-Length': Buffer.byteLength(envelope)
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      resolve({ statusCode: 999, body: err.message });
    });

    req.write(envelope);
    req.end();
  });
}

async function run() {
  const path = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100';
  const ns = 'urn:sap-com:document:sap:rfc:functions';
  const randomFn = 'Z_RANDOM_DUMMY_FM_DOES_NOT_EXIST';
  
  console.log(`Calling with random non-existent FM: ${randomFn}...`);
  const res = await callSap(path, ns, randomFn, 'I_KUNNR', '0000000001');
  console.log(`Status: ${res.statusCode}`);
  console.log(`Body: ${res.body}`);
}

run();
