
function toggleTheme(){
  document.body.classList.toggle("dark");
}

function openTool(id){
  document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function closePanel(){
  stopQRScanner(true);
  document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
}

function comingSoon(name){
  alert(name+" is coming soon!");
}

// IMAGE TO PDF

const input=document.getElementById("imageInput");
const preview=document.getElementById("preview");
const makePDF=document.getElementById("makePDF");
const message=document.getElementById("pdfMessage");
const fileCount=document.getElementById("fileCount");
const pdfName=document.getElementById("pdfName");

let selectedImages=[];

input.addEventListener("change",function(){

  selectedImages=Array.from(input.files);
  preview.innerHTML="";
  message.textContent="";

  selectedImages.forEach(file=>{

    const item=document.createElement("div");
    item.className="preview-item";

    const img=document.createElement("img");
    img.src=URL.createObjectURL(file);

    const name=document.createElement("p");
    name.textContent=file.name;

    item.appendChild(img);
    item.appendChild(name);
    preview.appendChild(item);

  });

  fileCount.textContent=selectedImages.length
    ?selectedImages.length+" image(s) selected"
    :"No images selected";

  makePDF.disabled=selectedImages.length===0;

});

async function createPDF(){

  if(selectedImages.length===0)return;

  if(!window.jspdf){
    message.textContent="PDF library failed to load. Check internet connection.";
    return;
  }

  let filename=pdfName.value.trim();

  if(!filename){
    message.textContent="Please enter a PDF file name.";
    pdfName.focus();
    return;
  }

  filename=filename.replace(/[\\/:*?"<>|]/g,"-");
  filename=filename.replace(/\.pdf$/i,"");

  if(!filename){
    message.textContent="Please enter a valid file name.";
    return;
  }

  makePDF.disabled=true;
  message.textContent="Creating PDF...";

  try{

    const {jsPDF}=window.jspdf;
    let pdf=null;

    for(let i=0;i<selectedImages.length;i++){

      const file=selectedImages[i];
      const data=await readImage(file);

      const img=new Image();
      img.src=data;

      await new Promise((resolve,reject)=>{
        img.onload=resolve;
        img.onerror=reject;
      });

      const orientation=img.width>img.height
        ?"landscape"
        :"portrait";

      if(!pdf){
        pdf=new jsPDF({
          orientation:orientation,
          unit:"mm",
          format:"a4"
        });
      }else{
        pdf.addPage("a4",orientation);
      }

      const pageWidth=pdf.internal.pageSize.getWidth();
      const pageHeight=pdf.internal.pageSize.getHeight();

      const margin=10;
      const maxWidth=pageWidth-margin*2;
      const maxHeight=pageHeight-margin*2;

      const ratio=Math.min(
        maxWidth/img.width,
        maxHeight/img.height
      );

      const width=img.width*ratio;
      const height=img.height*ratio;

      const canvas=document.createElement("canvas");
      canvas.width=img.width;
      canvas.height=img.height;

      const ctx=canvas.getContext("2d");

      ctx.fillStyle="#ffffff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0);

      const jpegData=canvas.toDataURL("image/jpeg",0.92);

      pdf.addImage(
        jpegData,
        "JPEG",
        (pageWidth-width)/2,
        (pageHeight-height)/2,
        width,
        height
      );

    }

    pdf.save(filename+".pdf");

    message.textContent="✓ "+filename+".pdf created successfully!";

  }catch(error){

    message.textContent="Could not create PDF. Try another image.";

  }finally{

    makePDF.disabled=selectedImages.length===0;

  }

}

function readImage(file){

  return new Promise((resolve,reject)=>{

    const reader=new FileReader();

    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;

    reader.readAsDataURL(file);

  });

}

// QR CODE GENERATOR

let generatedQRCanvas = null;

function generateQR(){

  const text = document.getElementById("qrText").value.trim();
  const result = document.getElementById("qrResult");
  const status = document.getElementById("qrMessage");
  const download = document.getElementById("downloadQR");

  result.innerHTML = "";
  status.textContent = "";
  download.disabled = true;
  generatedQRCanvas = null;

  if(!text){
    status.textContent = "Please enter text or a URL first.";
    return;
  }

  if(typeof QRCode === "undefined"){
    status.textContent = "QR library failed to load. Check internet connection.";
    return;
  }

  try{

    new QRCode(result, {
      text: text,
      width: 260,
      height: 260,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });

    status.textContent = "QR code generated successfully!";
    download.disabled = false;

  }catch(error){

    result.innerHTML = "";
    status.textContent = "Unable to create QR code.";

  }

}

function downloadQR(){

  const result = document.getElementById("qrResult");
  const canvas = result.querySelector("canvas");
  const img = result.querySelector("img");

  let imageData = null;

  if(canvas){
    imageData = canvas.toDataURL("image/png");
  }else if(img && img.src){
    imageData = img.src;
  }

  if(!imageData){
    document.getElementById("qrMessage").textContent =
      "QR code is not ready to download.";
    return;
  }

  const link = document.createElement("a");

  link.download = "Smart-Tools-QR.png";
  link.href = imageData;
  link.click();

}


// QR CODE SCANNER
let qrScanner = null;
let scannerRunning = false;

async function startQRScanner(){
  const message = document.getElementById("scannerMessage");
  const startButton = document.getElementById("startScanner");
  const stopButton = document.getElementById("stopScanner");
  const resultBox = document.getElementById("scannerResult");

  if(typeof Html5Qrcode === "undefined"){
    message.textContent = "Scanner library could not load. Please check your internet connection and try again.";
    return;
  }
  if(scannerRunning) return;

  startButton.disabled = true;
  message.textContent = "Requesting camera access...";
  resultBox.hidden = true;

  try{
    if(!qrScanner){
      qrScanner = new Html5Qrcode("qr-reader");
    }

    await qrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1.0 },
      async decodedText => {
        if(!scannerRunning) return;
        document.getElementById("scannerText").textContent = decodedText;
        resultBox.hidden = false;
        message.textContent = "QR code scanned successfully!";
        await stopQRScanner(true);
      },
      () => {}
    );

    scannerRunning = true;
    startButton.disabled = true;
    stopButton.disabled = false;
    message.textContent = "Camera is active. Point it at a QR code.";
  }catch(error){
    scannerRunning = false;
    startButton.disabled = false;
    stopButton.disabled = true;
    const detail = (error && error.message) ? error.message : "";
    message.textContent = detail.toLowerCase().includes("permission")
      ? "Camera permission was denied. Allow camera access in your browser settings and try again."
      : "Could not start the camera. Check camera permission and make sure no other app is using it.";
  }
}

async function stopQRScanner(silent = false){
  const startButton = document.getElementById("startScanner");
  const stopButton = document.getElementById("stopScanner");
  const message = document.getElementById("scannerMessage");

  if(qrScanner && scannerRunning){
    try{
      await qrScanner.stop();
      qrScanner.clear();
    }catch(error){
      console.warn("Could not stop QR scanner cleanly.", error);
    }
  }
  scannerRunning = false;
  if(startButton) startButton.disabled = false;
  if(stopButton) stopButton.disabled = true;
  if(!silent && message) message.textContent = "Camera stopped.";
}


// SCAN QR CODE FROM A GALLERY IMAGE
async function scanQRFromImage(event){
  const file = event.target.files && event.target.files[0];
  const input = event.target;
  const message = document.getElementById("scannerMessage");
  const resultBox = document.getElementById("scannerResult");
  const chooseButton = document.getElementById("chooseQRImage");

  if(!file) return;

  resultBox.hidden = true;

  if(!file.type || !file.type.startsWith("image/")){
    message.textContent = "Please choose a valid image file.";
    input.value = "";
    return;
  }

  if(typeof Html5Qrcode === "undefined"){
    message.textContent = "Scanner library could not load. Check your internet connection.";
    input.value = "";
    return;
  }

  chooseButton.disabled = true;
  message.textContent = "Scanning selected image...";

  try{
    if(scannerRunning){
      await stopQRScanner(true);
    }

    if(!qrScanner){
      qrScanner = new Html5Qrcode("qr-reader");
    }

    const decodedText = await qrScanner.scanFile(file, true);
    document.getElementById("scannerText").textContent = decodedText;
    resultBox.hidden = false;
    message.textContent = "QR code found in the selected image!";
  }catch(error){
    console.warn("Gallery QR scan failed:", error);
    message.textContent = "No readable QR code found in this image. Try another clear photo.";
  }finally{
    chooseButton.disabled = false;
    input.value = "";
  }
}


// CALCULATOR
let calcCurrent = "0";
let calcPrevious = null;
let calcOperator = null;
let calcAwaitingNext = false;
let calcExpressionText = "";
let calcPercentDisplay = null;

function calculatorRender(){
  const display = document.getElementById("calcDisplay");
  const expression = document.getElementById("calcExpression");
  if(!display || !expression) return;
  display.textContent = calcPercentDisplay || calcFormat(calcCurrent);
  expression.textContent = calcExpressionText;
}

function calcFormat(value){
  if(value === "Error") return value;
  const number = Number(value);
  if(!Number.isFinite(number)) return "Error";
  return new Intl.NumberFormat("en-US", {maximumFractionDigits:10}).format(number);
}

function calculatorDigit(digit){
  calcPercentDisplay = null;
  if(calcCurrent === "Error" || calcAwaitingNext){
    calcCurrent = digit;
    calcAwaitingNext = false;
  }else if(calcCurrent.replace("-","").replace(".","").length < 14){
    calcCurrent = calcCurrent === "0" ? digit : calcCurrent + digit;
  }
  calculatorRender();
}

function calculatorDecimal(){
  calcPercentDisplay = null;
  if(calcCurrent === "Error" || calcAwaitingNext){
    calcCurrent = "0.";
    calcAwaitingNext = false;
  }else if(!calcCurrent.includes(".")){
    calcCurrent += ".";
  }
  calculatorRender();
}

function calculatorClear(){
  calcPercentDisplay = null;
  calcCurrent = "0";
  calcPrevious = null;
  calcOperator = null;
  calcAwaitingNext = false;
  calcExpressionText = "";
  calculatorRender();
}

function calculatorSign(){
  calcPercentDisplay = null;
  if(calcCurrent === "0" || calcCurrent === "Error") return;
  calcCurrent = calcCurrent.startsWith("-") ? calcCurrent.slice(1) : "-" + calcCurrent;
  calculatorRender();
}

function calculatorPercent(){
  if(calcCurrent === "Error" || calcAwaitingNext) return;

  const current = Number(calcCurrent);
  const typedPercent = calcFormat(calcCurrent) + "%";

  // Match common calculator behavior: + / − use a percentage of the first value.
  // × / ÷ convert the entered percentage to its decimal value.
  if(calcOperator && calcPrevious !== null){
    if(calcOperator === "+" || calcOperator === "−"){
      calcCurrent = String(calcPrevious * current / 100);
    }else{
      calcCurrent = String(current / 100);
    }
  }else{
    calcCurrent = String(current / 100);
  }

  calcPercentDisplay = typedPercent;
  calcAwaitingNext = false;
  calculatorRender();
}

function calculatorBackspace(){
  calcPercentDisplay = null;
  if(calcCurrent === "Error" || calcAwaitingNext){
    calcCurrent = "0";
    calcAwaitingNext = false;
  }else{
    calcCurrent = calcCurrent.length <= 1 || (calcCurrent.length === 2 && calcCurrent.startsWith("-"))
      ? "0" : calcCurrent.slice(0,-1);
  }
  calculatorRender();
}

function calcCompute(a,b,operator){
  if(operator === "+") return a+b;
  if(operator === "−") return a-b;
  if(operator === "×") return a*b;
  if(operator === "÷") return b === 0 ? null : a/b;
  return b;
}

function calculatorOperator(operator){
  if(calcCurrent === "Error") return;
  const current = Number(calcCurrent);
  if(calcOperator && !calcAwaitingNext){
    const result = calcCompute(calcPrevious,current,calcOperator);
    if(result === null || !Number.isFinite(result)){
      calcCurrent = "Error";
      calcPrevious = null;
      calcOperator = null;
      calcExpressionText = "Cannot divide by zero";
      calculatorRender();
      return;
    }
    calcCurrent = String(Number(result.toPrecision(12)));
  }
  calcPrevious = Number(calcCurrent);
  calcOperator = operator;
  calcAwaitingNext = true;
  calcExpressionText = calcFormat(calcCurrent) + " " + operator;
  calculatorRender();
}

function calculatorEquals(){
  if(!calcOperator || calcPrevious === null || calcCurrent === "Error" || calcAwaitingNext) return;
  const first = calcPrevious;
  const second = Number(calcCurrent);
  const operator = calcOperator;
  const result = calcCompute(first,second,operator);
  calcExpressionText = calcFormat(String(first)) + " " + operator + " " + (calcPercentDisplay || calcFormat(calcCurrent)) + " =";
  if(result === null || !Number.isFinite(result)){
    calcCurrent = "Error";
    calcExpressionText = "Cannot divide by zero";
  }else{
    calcCurrent = String(Number(result.toPrecision(12)));
  }
  calcPrevious = null;
  calcOperator = null;
  calcPercentDisplay = null;
  calcAwaitingNext = true;
  calculatorRender();
}
