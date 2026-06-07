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
  const customerId = '0000002002';

  // Test 1: passing IT_DELIVERY before P_CUST_ID
  console.log('--- Test 1: IT_DELIVERY before P_CUST_ID ---');
  const res1 = await callSap(
    '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100',
    ns,
    'ZFM_SD_DELIVERY_FINAL_093',
    `<IT_DELIVERY/>\n<P_CUST_ID>${customerId}</P_CUST_ID>`
  );
  console.log(`Status: ${res1.statusCode}`);
  console.log(`Body: ${res1.body.slice(0, 1500)}\n`);

  // Test 2: passing P_CUST_ID before IT_DELIVERY
  console.log('--- Test 2: P_CUST_ID before IT_DELIVERY ---');
  const res2 = await callSap(
    '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100',
    ns,
    'ZFM_SD_DELIVERY_FINAL_093',
    `<P_CUST_ID>${customerId}</P_CUST_ID>\n<IT_DELIVERY/>`
  );
  console.log(`Status: ${res2.statusCode}`);
  console.log(`Body: ${res2.body.slice(0, 500)}\n`);
  
  // Test 3: Inquiry with customerId 0000002002
  console.log('--- Test 3: Inquiry with customerId 0000002002 ---');
  const res3 = await callSap(
    '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
    ns,
    'ZFM_SD_INQUIRY_FINAL_093',
    `<P_CUST_ID>${customerId}</P_CUST_ID>`
  );
  console.log(`Status: ${res3.statusCode}`);
  console.log(`Body: ${res3.body.slice(0, 1500)}\n`);
}

run();
