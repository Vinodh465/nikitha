const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(ns, functionName, paramXml) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="${ns}">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${functionName}>
      ${paramXml}
    </urn:${functionName}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function callSap(path, ns, functionName, paramXml) {
  return new Promise((resolve) => {
    const envelope = buildEnvelope(ns, functionName, paramXml);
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
  const fns = [
    'ZFM_SD_INQUIRY_FINAL_2193',
    'ZFM_SD_INQUIRY_FINAL_093',
    'ZFM_SD_INQUIRY_FINAL',
    'Z_CP_902095_INQUIRY_FM',
    'Z_CP_2193_INQUIRY_FM',
    'ZSD_INQUIRY_SRV_2193',
    'ZSD_INQUIRY_FINAL_2193',
    'ZFM_SD_INQUIRY_2193'
  ];

  const paramsList = [
    '<I_KUNNR>0000000001</I_KUNNR>',
    '<I_KUNNR>0000902095</I_KUNNR>',
    '<KUNNR>0000000001</KUNNR>',
    '<CUSTOMER>0000000001</CUSTOMER>',
    '' // empty
  ];

  const path = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100';
  const ns = 'urn:sap-com:document:sap:rfc:functions';

  for (const fn of fns) {
    for (const paramXml of paramsList) {
      const res = await callSap(path, ns, fn, paramXml);
      if (res.statusCode === 200) {
        console.log(`[SUCCESS] ${fn} with ${paramXml || 'no param'} -> Status 200`);
        console.log(res.body.slice(0, 1000));
        return;
      } else {
        const match = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
        const msg = match ? match[1].trim() : 'Unknown 500 error';
        // Only print if the error is NOT the generic "Web service processing error"
        if (!msg.includes('Web service processing error')) {
          console.log(`[DIFFERENT ERROR] ${fn} with ${paramXml || 'no param'}: Status ${res.statusCode} (${msg})`);
        }
      }
    }
  }
  console.log('Done probing details');
}

run();
