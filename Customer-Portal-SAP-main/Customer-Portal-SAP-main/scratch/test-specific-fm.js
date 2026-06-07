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
  const tests = [
    {
      name: 'Inquiry with 093',
      path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
      ns: 'urn:sap-com:document:sap:rfc:functions',
      fn: 'ZFM_SD_INQUIRY_FINAL_093',
      param: 'I_KUNNR'
    },
    {
      name: 'Inquiry with 2193',
      path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
      ns: 'urn:sap-com:document:sap:rfc:functions',
      fn: 'ZFM_SD_INQUIRY_FINAL_2193',
      param: 'I_KUNNR'
    },
    {
      name: 'Inquiry with MC-Style and 093',
      path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
      ns: 'urn:sap-com:document:sap:soap:functions:mc-style',
      fn: 'ZfmSdInquiryFinal093',
      param: 'IKunnr'
    },
    {
      name: 'Inquiry with MC-Style and 2193',
      path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
      ns: 'urn:sap-com:document:sap:soap:functions:mc-style',
      fn: 'ZfmSdInquiryFinal2193',
      param: 'IKunnr'
    }
  ];

  for (const t of tests) {
    console.log(`--- Running test: ${t.name} ---`);
    const res = await callSap(t.path, t.ns, t.fn, t.param, '0000000001');
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body: ${res.body}\n`);
  }
}

run();
