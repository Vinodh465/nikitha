const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(functionName, kunnr) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="urn:sap-com:document:sap:rfc:functions">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${functionName}>
      <I_KUNNR>${kunnr}</I_KUNNR>
    </urn:${functionName}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function callSap(path, functionName, kunnr, soapAction) {
  return new Promise((resolve, reject) => {
    const envelope = buildEnvelope(functionName, kunnr);
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    
    const headers = {
      'Content-Type': 'text/xml; charset=utf-8',
      'Authorization': `Basic ${auth}`,
      'Content-Length': Buffer.byteLength(envelope)
    };

    if (soapAction !== undefined) {
      headers['SOAPAction'] = soapAction;
    }

    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'POST',
      headers: headers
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
  const kunnr = '0000000001';
  const path = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100';
  const fn = 'ZFM_SD_INQUIRY_FINAL_093';

  const actions = [
    { name: 'Mismatched (Current)', val: `"urn:sap-com:document:sap:rfc:functions:${fn}"` },
    { name: 'Empty String', val: '""' },
    { name: 'Omitted', val: undefined },
    { name: 'Simple Name', val: `"${fn}"` },
    { name: 'Short URN', val: `"urn:${fn}"` }
  ];

  for (const act of actions) {
    try {
      console.log(`Testing SOAPAction: ${act.name} (${act.val})`);
      const res = await callSap(path, fn, kunnr, act.val);
      console.log(`Status: ${res.statusCode}`);
      if (res.statusCode === 200 && !res.body.includes('Fault')) {
        console.log('SUCCESS! Response excerpt:');
        console.log(res.body.slice(0, 500));
        break;
      } else {
        const errorMatch = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
        const msg = errorMatch ? errorMatch[1].trim() : 'No faultstring';
        console.log(`Result: ${msg.slice(0, 80)}`);
      }
      console.log('-----------------------------\n');
    } catch (e) {
      console.error('Error:', e.message);
    }
  }
}

run();
