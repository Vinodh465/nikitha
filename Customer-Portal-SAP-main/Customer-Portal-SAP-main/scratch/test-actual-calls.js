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
  const ns = 'urn:sap-com:document:sap:rfc:functions';
  const customerId = '0000902095'; // Or padded customer number

  console.log('--- Testing Inquiry service ---');
  const resInq = await callSap(
    '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
    ns,
    'ZFM_SD_INQUIRY_FINAL_093',
    `<P_CUST_ID>${customerId}</P_CUST_ID>`
  );
  console.log(`Status: ${resInq.statusCode}`);
  console.log(`Body (first 1000 chars):`);
  console.log(resInq.body.slice(0, 1000));
  console.log('-------------------------------\n');

  console.log('--- Testing Delivery service ---');
  const resDel = await callSap(
    '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100',
    ns,
    'ZFM_SD_DELIVERY_FINAL_093',
    `<P_CUST_ID>${customerId}</P_CUST_ID>`
  );
  console.log(`Status: ${resDel.statusCode}`);
  console.log(`Body (first 1000 chars):`);
  console.log(resDel.body.slice(0, 1000));
}

run();
