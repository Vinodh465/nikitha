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

  const params = ['I_KUNNR', 'KUNNR', 'IM_KUNNR', 'IV_KUNNR', 'CUSTOMER'];
  const kunnr = '0000000001';

  console.log('=== PROBING INQUIRY SERVICE ===');
  const inquiryOps = ['ZFM_SD_INQUIRY_FINAL_093', 'ZFM_SD_INQUIRY_FINAL_2193', 'ZSD_INQUIRY_SRV_2193', 'zsd_inquiry_srv_2193'];
  const inquiryPath = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100';

  let foundInquiry = false;
  for (const ns of namespaces) {
    if (foundInquiry) break;
    for (const op of inquiryOps) {
      if (foundInquiry) break;
      for (const param of params) {
        try {
          const res = await callSap(inquiryPath, ns, op, param, kunnr);
          if (res.statusCode === 200 && !res.body.includes('Fault')) {
            console.log(`\n[SUCCESS FOUND] INQUIRY:`);
            console.log(`Namespace:  ${ns}`);
            console.log(`Operation:  ${op}`);
            console.log(`Parameter:  ${param}`);
            console.log(`Response length: ${res.body.length}`);
            console.log('Response excerpt (first 500 chars):');
            console.log(res.body.slice(0, 500));
            foundInquiry = true;
            break;
          }
        } catch (e) {
          // ignore error
        }
      }
    }
  }

  console.log('\n=== PROBING DELIVERY SERVICE ===');
  const deliveryOps = ['ZFM_SD_DELIVERY_FINAL_093', 'ZFM_SD_DELIVERY_FINAL_2193', 'ZSD_DELIVERY_SRV_2193', 'zsd_delivery_srv_2193'];
  const deliveryPath = '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100';

  let foundDelivery = false;
  for (const ns of namespaces) {
    if (foundDelivery) break;
    for (const op of deliveryOps) {
      if (foundDelivery) break;
      for (const param of params) {
        try {
          const res = await callSap(deliveryPath, ns, op, param, kunnr);
          if (res.statusCode === 200 && !res.body.includes('Fault')) {
            console.log(`\n[SUCCESS FOUND] DELIVERY:`);
            console.log(`Namespace:  ${ns}`);
            console.log(`Operation:  ${op}`);
            console.log(`Parameter:  ${param}`);
            console.log(`Response length: ${res.body.length}`);
            console.log('Response excerpt (first 500 chars):');
            console.log(res.body.slice(0, 500));
            foundDelivery = true;
            break;
          }
        } catch (e) {
          // ignore error
        }
      }
    }
  }

  if (!foundInquiry) console.log('\nCould not find working configuration for INQUIRY.');
  if (!foundDelivery) console.log('Could not find working configuration for DELIVERY.');
}

run();
