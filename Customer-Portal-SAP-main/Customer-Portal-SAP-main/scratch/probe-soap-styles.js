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
  return new Promise((resolve, reject) => {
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

  const fnNames = {
    inquiry: ['ZFM_SD_INQUIRY_FINAL_093', 'ZfmSdInquiryFinal093', 'zfm_sd_inquiry_final_093'],
    delivery: ['ZFM_SD_DELIVERY_FINAL_093', 'ZfmSdDeliveryFinal093', 'zfm_sd_delivery_final_093']
  };

  const params = ['I_KUNNR', 'KUNNR', 'IM_KUNNR', 'IV_KUNNR', 'CUSTOMER'];
  const kunnr = '0000902095';

  console.log('=== STARTING SOAP STYLE PROBING ===\n');

  for (const ns of namespaces) {
    for (const fn of fnNames.inquiry) {
      for (const param of params) {
        try {
          const res = await callSap(
            '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
            ns,
            fn,
            param,
            kunnr
          );
          
          if (res.statusCode === 200 && !res.body.includes('Fault')) {
            console.log(`[SUCCESS] INQUIRY: NS="${ns}", FN="${fn}", PARAM="${param}"`);
            console.log('Response (excerpt):', res.body.slice(0, 800));
            // Let's print out what elements are inside to confirm it's actually data and not an empty success
            return; // Found it, we can stop for inquiry
          } else {
            // Check if it's a 500 error or auth error
            const errorMatch = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
            const msg = errorMatch ? errorMatch[1].trim() : 'Unknown error';
            console.log(`[FAILED] NS="${ns}" FN="${fn}" PARAM="${param}" -> Status ${res.statusCode} (${msg.slice(0, 60)})`);
          }
        } catch (e) {
          console.log(`[ERROR] ${e.message}`);
        }
      }
    }
  }
}

run();
