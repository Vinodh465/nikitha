const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function buildEnvelope(ns, functionName, paramName, kunnr) {
  if (paramName) {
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
  } else {
    return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:urn="${ns}">
  <soapenv:Header/>
  <soapenv:Body>
    <urn:${functionName}/>
  </soapenv:Body>
</soapenv:Envelope>`;
  }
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

// Generate combinations to probe
const basesInquiry = [
  'ZFM_SD_INQUIRY_FINAL_2193',
  'ZFM_SD_INQUIRY_FINAL_093',
  'Z_CP_2193_INQUIRY_FM',
  'Z_CP_2193_INQ_FM',
  'Z_CP_2193_INQUIRY',
  'Z_CP_2193_INQ',
  'ZSD_INQUIRY_SRV_2193',
  'ZSD_INQUIRY_2193',
  'ZFM_SD_INQUIRY_2193',
  'ZFM_INQUIRY_2193',
  'ZFM_SD_INQUIRY_FINAL',
  'ZFM_SD_INQ_FINAL_2193',
  'Z_CP_2193_SD_FM',
  'Z_CP_902095_INQUIRY_FM',
  'Z_CP_902095_INQ_FM'
];

const basesDelivery = [
  'ZFM_SD_DELIVERY_FINAL_2193',
  'ZFM_SD_DELIVERY_FINAL_093',
  'Z_CP_2193_DELIVERY_FM',
  'Z_CP_2193_DEL_FM',
  'Z_CP_2193_LOD_FM',
  'Z_CP_2193_DELIVERY',
  'Z_CP_2193_DEL',
  'Z_CP_2193_LOD',
  'ZSD_DELIVERY_SRV_2193',
  'ZSD_DELIVERY_2193',
  'ZFM_SD_DELIVERY_2193',
  'ZFM_DELIVERY_2193',
  'ZFM_SD_DELIVERY_FINAL',
  'ZFM_SD_DEL_FINAL_2193',
  'Z_CP_2193_SD_FM',
  'Z_CP_902095_DELIVERY_FM',
  'Z_CP_902095_DEL_FM',
  'Z_CP_902095_LOD_FM'
];

const namespaces = [
  'urn:sap-com:document:sap:rfc:functions',
  'urn:sap-com:document:sap:soap:functions:mc-style'
];

const params = [
  'I_KUNNR',
  'KUNNR',
  'IM_KUNNR',
  'IV_KUNNR',
  'CUSTOMER',
  '' // empty means no param tag
];

async function probeService(name, path, bases) {
  console.log(`\n=== PROBING ${name} ===`);
  const kunnr = '0000000001';
  let successCount = 0;

  for (const ns of namespaces) {
    for (const fn of bases) {
      for (const param of params) {
        const res = await callSap(path, ns, fn, param, kunnr);
        if (res.statusCode === 200 && !res.body.includes('Fault')) {
          console.log(`\n[SUCCESS FOUND] ${name}:`);
          console.log(`Namespace:  ${ns}`);
          console.log(`Function:   ${fn}`);
          console.log(`Parameter:  ${param}`);
          console.log(`Response length: ${res.body.length}`);
          console.log(`Excerpt: ${res.body.slice(0, 500)}`);
          successCount++;
          return true;
        } else if (res.statusCode === 200) {
          // It's 200 but contains Soap Fault
          const faultMatch = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
          const faultMsg = faultMatch ? faultMatch[1].trim() : 'Soap Fault';
          // If it's a specific SAP error (like customer not found or missing fields) rather than "Operation not active" or "Function not found", it might be the right function!
          if (!faultMsg.includes('Function') && !faultMsg.includes('Operation') && !faultMsg.includes('not active') && !faultMsg.includes('not supported')) {
             console.log(`[POTENTIAL] ${fn} (NS=${ns}, Param=${param}): 200 with Fault: ${faultMsg.slice(0, 80)}`);
          }
        } else {
          // Status 500
          const faultMatch = res.body.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/);
          const faultMsg = faultMatch ? faultMatch[1].trim() : 'HTTP 500';
          if (!faultMsg.includes('Web service processing error') && !faultMsg.includes('Configuration error')) {
            console.log(`[DEBUG] ${fn} (NS=${ns}): Status ${res.statusCode} (${faultMsg.slice(0, 60)})`);
          }
        }
      }
    }
  }
  return false;
}

async function run() {
  const inqOk = await probeService('INQUIRY', '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100', basesInquiry);
  const delOk = await probeService('DELIVERY', '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100', basesDelivery);
  
  if (!inqOk) console.log('\nFailed to find working config for INQUIRY');
  if (!delOk) console.log('\nFailed to find working config for DELIVERY');
}

run();
