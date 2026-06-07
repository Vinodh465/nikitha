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
  const path = '/sap/bc/srt/scs/sap/zws_cp_profile_902095?sap-client=100&wsdl=1.1';
  console.log(`Fetching working profile WSDL: ${path}...`);
  const res = await fetchUrl(path);
  console.log(`Status: ${res.statusCode}`);
  console.log(`Body (first 600 chars):`);
  console.log(res.body.slice(0, 600));
}

run();
