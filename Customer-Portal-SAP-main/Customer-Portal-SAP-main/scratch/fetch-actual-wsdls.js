const http = require('http');
const fs = require('fs');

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
  const inquiryPath = '/sap/bc/srt/rfc/sap/zsd_inquiry_srv_2193/100/zsd_inquiry_srv_2193/zsd_inquiry_srv_2193?wsdl=1.1';
  const deliveryPath = '/sap/bc/srt/rfc/sap/zsd_delivery_srv_2193/100/zsd_delivery_srv_2193/zsd_delivery_srv_2193?wsdl=1.1';

  console.log(`Fetching Inquiry WSDL from: ${inquiryPath}...`);
  const resInq = await fetchUrl(inquiryPath);
  console.log(`Inquiry Status: ${resInq.statusCode}`);
  if (resInq.statusCode === 200) {
    fs.writeFileSync('scratch/inquiry_actual.wsdl', resInq.body);
    console.log('Saved scratch/inquiry_actual.wsdl');
  } else {
    console.log('Failed to fetch Inquiry WSDL:', resInq.body.slice(0, 300));
  }

  console.log(`Fetching Delivery WSDL from: ${deliveryPath}...`);
  const resDel = await fetchUrl(deliveryPath);
  console.log(`Delivery Status: ${resDel.statusCode}`);
  if (resDel.statusCode === 200) {
    fs.writeFileSync('scratch/delivery_actual.wsdl', resDel.body);
    console.log('Saved scratch/delivery_actual.wsdl');
  } else {
    console.log('Failed to fetch Delivery WSDL:', resDel.body.slice(0, 300));
  }
}

run();
