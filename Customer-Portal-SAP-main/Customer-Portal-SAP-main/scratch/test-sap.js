const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(functionName, innerXml) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="urn:sap-com:document:sap:rfc:functions">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${functionName}>
      ${innerXml}
    </urn:${functionName}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function callSap(path, functionName, innerXml) {
  return new Promise((resolve, reject) => {
    const envelope = buildEnvelope(functionName, innerXml);
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': `"urn:sap-com:document:sap:rfc:functions:${functionName}"`,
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
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(envelope);
    req.end();
  });
}

async function run() {
  console.log('--- Calling Inquiry with empty body ---');
  try {
    const res = await callSap(
      '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
      'ZFM_SD_INQUIRY_FINAL_093',
      ''
    );
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body: ${res.body}`);
  } catch (err) {
    console.error('Error:', err.message);
  }

  console.log('\n--- Calling Delivery with empty body ---');
  try {
    const res = await callSap(
      '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100',
      'ZFM_SD_DELIVERY_FINAL_093',
      ''
    );
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body: ${res.body}`);
  } catch (err) {
    console.error('Error:', err.message);
  }
}

run();
