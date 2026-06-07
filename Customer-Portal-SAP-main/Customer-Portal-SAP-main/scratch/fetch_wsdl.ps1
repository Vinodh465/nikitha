$username = "K902095"
$password = "Nikhi@2004"
$secpasswd = ConvertTo-SecureString $password -AsPlainText -Force
$mycreds = New-Object System.Management.Automation.PSCredential ($username, $secpasswd)

Write-Host "Fetching Inquiry WSDL..."
try {
    $wsdlInquiry = Invoke-WebRequest -Uri "http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100&wsdl=1.1" -Credential $mycreds -TimeoutSec 10
    $wsdlInquiry.Content | Out-File -FilePath "e:\niki\Customer-Portal-SAP-main\Customer-Portal-SAP-main\scratch\inquiry_wsdl.xml"
    Write-Host "Successfully saved Inquiry WSDL"
} catch {
    Write-Error $_
}

Write-Host "Fetching Delivery WSDL..."
try {
    $wsdlDelivery = Invoke-WebRequest -Uri "http://AZKTLDS5CP.kcloud.com:8000/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100&wsdl=1.1" -Credential $mycreds -TimeoutSec 10
    $wsdlDelivery.Content | Out-File -FilePath "e:\niki\Customer-Portal-SAP-main\Customer-Portal-SAP-main\scratch\delivery_wsdl.xml"
    Write-Host "Successfully saved Delivery WSDL"
} catch {
    Write-Error $_
}
