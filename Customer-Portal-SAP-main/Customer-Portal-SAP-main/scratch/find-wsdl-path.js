const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function fetchUrl(path) {
  return new Promise((resolve) => {
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`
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
      resolve({ statusCode: 999, body: err.message });
    });

    req.end();
  });
}

async function run() {
  const formats = [
    // Standard binding WSDL
    '/sap/bc/srt/scs/sap/zws_cp_profile_902095?wsdl=1.1&sap-client=100',
    '/sap/bc/srt/scs/sap/zws_cp_profile_902095?wsdl=1.1',
    '/sap/bc/srt/scs/sap/zws_cp_profile_902095?wsdl',
    
    // Service Info path
    '/sap/bc/srt/wsdl/srvc_info/sap/bc/srt/scs/sap/zws_cp_profile_902095?sap-client=100',
    
    // Alternative WSDL paths in SAP
    '/sap/bc/srt/wsdl/sap/zws_cp_profile_902095?sap-client=100',
    '/sap/bc/srt/wsdl/sap/zws_cp_profile_902095?wsdl=1.1',
    '/sap/bc/srt/rfc/sap/zws_cp_profile_902095/100/zws_cp_profile_902095/zws_cp_profile_902095?wsdl=1.1',
    
    // Try accessing via the service definition name if we can guess it
    '/sap/bc/srt/wsdl/srvc_info/sap/bc/srt/scs/sap/zws_cp_profile_902095?wsdl=1.1',
    '/sap/bc/srt/wsdl/bndg_info/sap/bc/srt/scs/sap/zws_cp_profile_902095?wsdl=1.1'
  ];

  for (const path of formats) {
    console.log(`Trying path: ${path}`);
    const res = await fetchUrl(path);
    console.log(`Status: ${res.statusCode}`);
    if (res.statusCode === 200 && !res.body.includes('<errorText>WSP Exception')) {
      console.log('SUCCESS! Found working WSDL path format!');
      console.log(res.body.slice(0, 1000));
      return;
    } else {
      console.log(`Body (first 150 chars): ${res.body.slice(0, 150).replace(/\r?\n|\r/g, ' ')}`);
    }
    console.log('-------------------\n');
  }
}

run();
