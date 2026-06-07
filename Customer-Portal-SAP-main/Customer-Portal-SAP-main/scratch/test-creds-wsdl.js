const http = require('http');

const creds = [
  { user: 'K902095', pass: 'Nikhi@2004' },
  { user: 'CPUSER', pass: 'Welcome@1' }
];

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function fetchWsdl(username, password) {
  return new Promise((resolve) => {
    const auth = Buffer.from(`${username}:${password}`).toString('base64');
    const path = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100&wsdl=1.1';
    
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
  for (const cred of creds) {
    console.log(`Testing WSDL fetch with user: ${cred.user}...`);
    const res = await fetchWsdl(cred.user, cred.pass);
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body (first 300 chars): ${res.body.slice(0, 300)}`);
    console.log('-------------------------------\n');
  }
}

run();
