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

function callSap(path, functionName, kunnr) {
  return new Promise((resolve, reject) => {
    const envelope = buildEnvelope(functionName, kunnr);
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
  const kunnrs = ['0000902095', '902095', '0000000001', '0000000002'];
  
  console.log('--- Testing Working Profile FM: Z_CP_902095_PROFILE_FM ---');
  for (const kunnr of kunnrs) {
    try {
      console.log(`Querying profile for KUNNR: ${kunnr}...`);
      const res = await callSap(
        '/sap/bc/srt/scs/sap/zws_cp_profile_902095?sap-client=100',
        'Z_CP_902095_PROFILE_FM',
        kunnr
      );
      console.log(`Status: ${res.statusCode}`);
      if (res.statusCode === 200 && !res.body.includes('Fault')) {
        console.log('Success! Response excerpt:');
        console.log(res.body.slice(0, 500));
      } else {
        console.log('Response excerpt:', res.body.slice(0, 300));
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  }

  console.log('\n--- Testing Working Dashboard FM: Z_CP_902095_SD_FM ---');
  for (const kunnr of kunnrs) {
    try {
      console.log(`Querying dashboard for KUNNR: ${kunnr}...`);
      const res = await callSap(
        '/sap/bc/srt/scs/sap/zws_cp_sd_902095?sap-client=100',
        'Z_CP_902095_SD_FM',
        kunnr
      );
      console.log(`Status: ${res.statusCode}`);
      if (res.statusCode === 200 && !res.body.includes('Fault')) {
        console.log('Success! Response excerpt:');
        console.log(res.body.slice(0, 500));
      } else {
        console.log('Response excerpt:', res.body.slice(0, 300));
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  }
}

run();
