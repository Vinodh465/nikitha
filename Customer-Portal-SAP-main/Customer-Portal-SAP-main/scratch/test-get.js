const http = require('http');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function getUrl(path) {
  return new Promise((resolve, reject) => {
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
      reject(err);
    });

    req.end();
  });
}

async function run() {
  const paths = [
    '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100',
    '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100'
  ];

  for (const path of paths) {
    try {
      console.log(`GET ${path}...`);
      const res = await getUrl(path);
      console.log(`Status: ${res.statusCode}`);
      console.log(`Content-Type: ${res.headers['content-type']}`);
      console.log(`Body (first 500 chars):`);
      console.log(res.body.slice(0, 500));
      console.log('-----------------------------\n');
    } catch (e) {
      console.error('Error:', e.message);
    }
  }
}

run();
