const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(ns, opName, paramName, kunnr) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="${ns}">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${opName}>
      <${paramName}>${kunnr}</${paramName}>
    </urn:${opName}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function callSap(path, ns, opName, paramName, kunnr) {
  return new Promise((resolve, reject) => {
    const envelope = buildEnvelope(ns, opName, paramName, kunnr);
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': `"${ns}:${opName}"`,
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
  const namespaces = [
    'urn:sap-com:document:sap:rfc:functions',
    'urn:sap-com:document:sap:soap:functions:mc-style'
  ];

  const opNames = [
    'ZFM_SD_INQUIRY_FINAL_093',
    'ZFM_SD_INQUIRY_FINAL_2193',
    'zsd_inquiry_srv_2193',
    'ZsdInquirySrv2193',
    'ZSD_INQUIRY_SRV_2193',
    'Inquiry',
    'GetInquiry',
    'ZFM_SD_DELIVERY_FINAL_093',
    'ZFM_SD_DELIVERY_FINAL_2193',
    'zsd_delivery_srv_2193',
    'ZsdDeliverySrv2193',
    'ZSD_DELIVERY_SRV_2193'
  ];

  const kunnr = '0000000001';

  console.log('=== STARTING OPERATION NAME PROBING ===\n');

  for (const ns of namespaces) {
    for (const op of opNames) {
      const isDel = op.toLowerCase().includes('del');
      const path = isDel 
        ? '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100'
        : '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100';
      
      try {
        const res = await callSap(path, ns, op, 'I_KUNNR', kunnr);
        if (res.statusCode === 200 && !res.body.includes('Fault')) {
          console.log(`[SUCCESS] NS="${ns}", OP="${op}", PARAM="I_KUNNR"`);
          console.log('Response (excerpt):', res.body.slice(0, 800));
          return;
        } else {
          const errorMatch = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
          const msg = errorMatch ? errorMatch[1].trim() : 'Unknown error';
          console.log(`[FAILED] NS="${ns}" OP="${op}" -> Status ${res.statusCode} (${msg.slice(0, 50)})`);
        }
      } catch (e) {
        console.log(`[ERROR] ${e.message}`);
      }
    }
  }
}

run();
