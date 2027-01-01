let smartToolsActivePanel=null;
function toggleTheme(){
  document.body.classList.toggle("dark");
}

function openTool(id){
  const target=document.getElementById(id);
  if(!target)return;
  document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
  target.classList.add("active");
  smartToolsActivePanel=id;
  if(history.state?.smartToolsPanel!==id){
    history.pushState({smartToolsPanel:id},"",location.href);
  }
}

function closePanel(fromHistory=false){
  stopQRScanner(true);
  document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
  smartToolsActivePanel=null;
  if(!fromHistory&&history.state?.smartToolsPanel){
    history.back();
  }
}

function initializeSmartToolsBackNavigation(){
  if(!history.state?.smartToolsHome){
    history.replaceState({smartToolsHome:true},"",location.href);
    history.pushState({smartToolsHomeGuard:true},"",location.href);
  }
  window.addEventListener("popstate",()=>{
    const active=document.querySelector(".panel.active");
    if(active){
      closePanel(true);
      return;
    }
    if(!history.state?.smartToolsHomeGuard){
      history.pushState({smartToolsHomeGuard:true},"",location.href);
    }
  });
}
initializeSmartToolsBackNavigation();

function comingSoon(name){
  let overlay=document.getElementById("comingSoonOverlay");
  if(!overlay){
    overlay=document.createElement("div");
    overlay.id="comingSoonOverlay";
    overlay.className="coming-soon-overlay";
    overlay.innerHTML='<div class="coming-soon-dialog" role="dialog" aria-modal="true" aria-labelledby="comingSoonTitle"><button class="coming-soon-close" type="button" aria-label="Close">×</button><div class="coming-soon-orbit"><span class="coming-soon-spark">✦</span><span class="coming-soon-icon">⚡</span></div><span class="coming-soon-eyebrow">IN THE WORKSHOP</span><h2 id="comingSoonTitle">Coming Soon</h2><p class="coming-soon-name"></p><div class="coming-soon-progress"><span></span></div><small>We are crafting something useful. Stay tuned!</small><button class="coming-soon-ok" type="button">Got it</button></div>';
    document.body.appendChild(overlay);
    const close=()=>{overlay.classList.remove("visible");setTimeout(()=>overlay.remove(),220);};
    overlay.querySelector(".coming-soon-close").addEventListener("click",close);
    overlay.querySelector(".coming-soon-ok").addEventListener("click",close);
    overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
  }
  overlay.querySelector(".coming-soon-name").textContent=name;
  requestAnimationFrame(()=>overlay.classList.add("visible"));
}

function animateSuccessMessage(element,message){
  if(!element)return;
  element.textContent=message;
  element.classList.remove("message-success-animated");
  void element.offsetWidth;
  element.classList.add("message-success-animated");
  if(element._successAnimationTimer)clearTimeout(element._successAnimationTimer);
  element._successAnimationTimer=setTimeout(()=>element.classList.remove("message-success-animated"),2600);
}

// MERGE PDF
let mergePdfFiles=[];
const mergePdfInput=document.getElementById("mergePdfInput");
if(mergePdfInput){
  mergePdfInput.addEventListener("change",event=>{
    const incoming=Array.from(event.target.files||[]);
    const status=document.getElementById("mergePdfMessage");
    status.textContent="";
    incoming.forEach(file=>{
      if(!file.name.toLowerCase().endsWith(".pdf") && file.type!=="application/pdf"){
        status.textContent=file.name+" is not a PDF file.";
        return;
      }
      if(mergePdfFiles.some(item=>item.name===file.name&&item.size===file.size&&item.lastModified===file.lastModified))return;
      mergePdfFiles.push(file);
    });
    event.target.value="";
    renderMergePdfList();
  });
}
function renderMergePdfList(){
  const list=document.getElementById("mergePdfList");
  const total=document.getElementById("mergeFileTotal");
  const meta=document.getElementById("mergeFileMeta");
  const button=document.getElementById("mergePdfButton");
  if(!list)return;
  total.textContent=mergePdfFiles.length+" FILE"+(mergePdfFiles.length===1?"":"S");
  meta.textContent=mergePdfFiles.length?mergePdfFiles.length+" PDF document(s) ready":"No files added yet";
  button.disabled=mergePdfFiles.length<2;
  if(!mergePdfFiles.length){list.innerHTML='<div class="merge-empty">Your selected PDF files will appear here.</div>';return;}
  list.innerHTML="";
  mergePdfFiles.forEach((file,index)=>{
    const row=document.createElement("div");
    row.className="merge-file-row";
    const info=document.createElement("div");
    info.className="merge-file-info";
    const icon=document.createElement("span");
    icon.className="merge-file-icon";icon.textContent="PDF";
    const details=document.createElement("div");details.className="merge-file-details";
    const name=document.createElement("strong");name.textContent=file.name;
    const size=document.createElement("small");size.textContent=formatMergeFileSize(file.size);
    details.append(name,size);info.append(icon,details);
    const actions=document.createElement("div");actions.className="merge-file-actions";
    const up=document.createElement("button");up.type="button";up.textContent="↑";up.title="Move up";up.disabled=index===0;up.onclick=()=>moveMergePdf(index,-1);
    const down=document.createElement("button");down.type="button";down.textContent="↓";down.title="Move down";down.disabled=index===mergePdfFiles.length-1;down.onclick=()=>moveMergePdf(index,1);
    const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remove file";remove.className="merge-remove";remove.onclick=()=>{mergePdfFiles.splice(index,1);renderMergePdfList();};
    actions.append(up,down,remove);row.append(info,actions);list.appendChild(row);
  });
}
function formatMergeFileSize(bytes){
  if(bytes<1024)return bytes+" B";
  if(bytes<1024*1024)return (bytes/1024).toFixed(1)+" KB";
  return (bytes/(1024*1024)).toFixed(2)+" MB";
}
function moveMergePdf(index,direction){
  const next=index+direction;
  if(next<0||next>=mergePdfFiles.length)return;
  [mergePdfFiles[index],mergePdfFiles[next]]=[mergePdfFiles[next],mergePdfFiles[index]];
  renderMergePdfList();
}
async function mergePDFs(){
  const message=document.getElementById("mergePdfMessage");
  const button=document.getElementById("mergePdfButton");
  let filename=document.getElementById("mergePdfName").value.trim();
  message.textContent="";
  if(mergePdfFiles.length<2){message.textContent="Please add at least two PDF files.";return;}
  if(!filename){message.textContent="Please enter an output file name.";return;}
  filename=filename.replace(/[\\/:*?"<>|]/g,"-").replace(/\.pdf$/i,"");
  if(!filename){message.textContent="Please enter a valid file name.";return;}
  if(!window.PDFLib){message.textContent="PDF engine could not load. Check your internet connection and try again.";return;}
  button.disabled=true;button.textContent="Merging PDFs…";
  try{
    const merged=await PDFLib.PDFDocument.create();
    for(let i=0;i<mergePdfFiles.length;i++){
      message.textContent="Processing "+(i+1)+" of "+mergePdfFiles.length+": "+mergePdfFiles[i].name;
      const bytes=await mergePdfFiles[i].arrayBuffer();
      const source=await PDFLib.PDFDocument.load(bytes);
      const pages=await merged.copyPages(source,source.getPageIndices());
      pages.forEach(page=>merged.addPage(page));
    }
    const output=await merged.save();
    const blob=new Blob([output],{type:"application/pdf"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download=filename+".pdf";document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    animateSuccessMessage(message,"✓ "+filename+".pdf downloaded successfully.");
  }catch(error){
    console.error("PDF merge failed:",error);
    message.textContent="Could not merge these PDFs. A file may be damaged, encrypted, or unsupported.";
  }finally{
    button.disabled=mergePdfFiles.length<2;button.textContent="Merge & Download PDF";
  }
}

// SPLIT PDF — EXTRACT SELECTED PAGES
let splitPdfFile=null,splitPdfPageCount=0;
const splitPdfInput=document.getElementById("splitPdfInput");
if(splitPdfInput){
  splitPdfInput.addEventListener("change",async event=>{
    const file=event.target.files&&event.target.files[0];
    const meta=document.getElementById("splitPdfMeta");
    const info=document.getElementById("splitPageInfo");
    const range=document.getElementById("splitPageRange");
    const button=document.getElementById("splitPdfButton");
    const message=document.getElementById("splitPdfMessage");
    splitPdfFile=null;splitPdfPageCount=0;range.value="";range.disabled=true;button.disabled=true;info.hidden=true;message.textContent="";
    if(!file)return;
    if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")){
      meta.textContent="Please select a valid PDF file.";event.target.value="";return;
    }
    meta.textContent="Reading "+file.name+"…";
    if(!window.PDFLib){meta.textContent="PDF engine unavailable. Check your internet connection.";return;}
    try{
      const doc=await PDFLib.PDFDocument.load(await file.arrayBuffer());
      splitPdfPageCount=doc.getPageCount();splitPdfFile=file;
      meta.textContent=file.name+" · "+formatMergeFileSize(file.size);
      document.getElementById("splitPageCount").textContent=splitPdfPageCount;
      info.hidden=false;range.disabled=false;range.placeholder="1-"+splitPdfPageCount;
      button.disabled=false;
    }catch(error){
      console.error("PDF read failed:",error);
      meta.textContent="Could not read this PDF. It may be damaged or password-protected.";
    }
  });
}
function parseSplitPageRanges(value,total){
  const parts=value.split(",").map(part=>part.trim()).filter(Boolean);
  if(!parts.length)throw new Error("Enter the page numbers you want to extract.");
  const pages=new Set();
  for(const part of parts){
    const match=part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if(!match)throw new Error("Use a format like 1-3, 5, 8-10.");
    const start=Number(match[1]),end=match[2]?Number(match[2]):start;
    if(start<1||end<start||end>total)throw new Error("Page range "+part+" is outside this document. It has "+total+" pages.");
    for(let page=start;page<=end;page++)pages.add(page);
  }
  return Array.from(pages).sort((a,b)=>a-b);
}
async function splitPDF(){
  const message=document.getElementById("splitPdfMessage");
  const button=document.getElementById("splitPdfButton");
  const range=document.getElementById("splitPageRange").value;
  let filename=document.getElementById("splitPdfName").value.trim();
  message.textContent="";
  if(!splitPdfFile){message.textContent="Please select a PDF file first.";return;}
  if(!filename){message.textContent="Please enter an output file name.";return;}
  filename=filename.replace(/[\\/:*?"<>|]/g,"-").replace(/\.pdf$/i,"");
  if(!filename){message.textContent="Please enter a valid file name.";return;}
  let pages;
  try{pages=parseSplitPageRanges(range,splitPdfPageCount);}
  catch(error){message.textContent=error.message;return;}
  if(!window.PDFLib){message.textContent="PDF engine could not load. Check your connection.";return;}
  button.disabled=true;button.textContent="Extracting pages…";
  try{
    const source=await PDFLib.PDFDocument.load(await splitPdfFile.arrayBuffer());
    const output=await PDFLib.PDFDocument.create();
    const copied=await output.copyPages(source,pages.map(page=>page-1));
    copied.forEach(page=>output.addPage(page));
    const bytes=await output.save();
    const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
    const link=document.createElement("a");link.href=url;link.download=filename+".pdf";
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    animateSuccessMessage(message,"✓ Extracted "+pages.length+" page(s) successfully.");
  }catch(error){
    console.error("PDF split failed:",error);
    message.textContent="Could not extract pages. This PDF may be encrypted or damaged.";
  }finally{button.disabled=!splitPdfFile;button.textContent="Extract & Download PDF";}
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

    animateSuccessMessage(message,"✓ "+filename+".pdf created successfully!");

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

    animateSuccessMessage(status,"✓ QR code generated successfully!");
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
        animateSuccessMessage(message,"✓ QR code scanned successfully!");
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


// UNIT CONVERTER
const converterUnits = {
  length: {
    label:"Length",
    units:[
      ["mm","Millimeter",0.001],["cm","Centimeter",0.01],["m","Meter",1],
      ["km","Kilometer",1000],["in","Inch",0.0254],["ft","Foot",0.3048],
      ["yd","Yard",0.9144],["mi","Mile",1609.344]
    ]
  },
  weight: {
    label:"Weight / Mass",
    units:[
      ["mg","Milligram",0.000001],["g","Gram",0.001],["kg","Kilogram",1],
      ["tonne","Metric ton",1000],["oz","Ounce",0.028349523125],["lb","Pound",0.45359237]
    ]
  },
  temperature: {
    label:"Temperature",
    units:[["c","Celsius"],["f","Fahrenheit"],["k","Kelvin"]]
  },
  area: {
    label:"Area",
    units:[
      ["sqm","Square meter",1],["sqkm","Square kilometer",1000000],
      ["sqft","Square foot",0.09290304],["sqyd","Square yard",0.83612736],
      ["acre","Acre",4046.8564224],["hectare","Hectare",10000]
    ]
  },
  volume: {
    label:"Volume",
    units:[
      ["ml","Milliliter",0.001],["l","Liter",1],["m3","Cubic meter",1000],
      ["tsp","Teaspoon (US)",0.00492892159375],["tbsp","Tablespoon (US)",0.01478676478125],
      ["cup","Cup (US)",0.2365882365],["gal","Gallon (US)",3.785411784]
    ]
  },
  speed: {
    label:"Speed",
    units:[
      ["mps","Meters/second",1],["kph","Kilometers/hour",1/3.6],
      ["mph","Miles/hour",0.44704],["knot","Knot",0.5144444444]
    ]
  },
  time: {
    label:"Time",
    units:[
      ["ms","Millisecond",0.001],["sec","Second",1],["min","Minute",60],
      ["hr","Hour",3600],["day","Day",86400],["week","Week",604800],
      ["year","Year (365 days)",31536000]
    ]
  },
  data: {
    label:"Digital Storage",
    units:[
      ["bit","Bit",1/8],["byte","Byte",1],["kb","Kilobyte (decimal)",1000],
      ["mb","Megabyte (decimal)",1000000],["gb","Gigabyte (decimal)",1000000000],
      ["tb","Terabyte (decimal)",1000000000000],
      ["kib","Kibibyte",1024],["mib","Mebibyte",1048576],
      ["gib","Gibibyte",1073741824],["tib","Tebibyte",1099511627776]
    ]
  }
};

function updateConverterUnits(){
  const category=document.getElementById("converterCategory").value;
  const from=document.getElementById("converterFrom");
  const to=document.getElementById("converterTo");
  const units=converterUnits[category].units;
  from.innerHTML="";
  to.innerHTML="";
  units.forEach((unit,index)=>{
    const optionFrom=document.createElement("option");
    optionFrom.value=unit[0];
    optionFrom.textContent=unit[1];
    from.appendChild(optionFrom);
    const optionTo=document.createElement("option");
    optionTo.value=unit[0];
    optionTo.textContent=unit[1];
    to.appendChild(optionTo);
    if(index===0) optionFrom.selected=true;
    if(index===Math.min(1,units.length-1)) optionTo.selected=true;
  });
  convertUnits();
}

function converterTemperature(value,from,to){
  let celsius;
  if(from==="c") celsius=value;
  else if(from==="f") celsius=(value-32)*5/9;
  else celsius=value-273.15;

  if(to==="c") return celsius;
  if(to==="f") return celsius*9/5+32;
  return celsius+273.15;
}

function converterFormat(value){
  if(!Number.isFinite(value)) return "Not a valid result";
  if(Object.is(value,-0)) value=0;
  return new Intl.NumberFormat("en-US",{
    maximumSignificantDigits:12,
    useGrouping:true
  }).format(value);
}

function convertUnits(){
  const category=document.getElementById("converterCategory");
  const input=document.getElementById("converterInput");
  const from=document.getElementById("converterFrom");
  const to=document.getElementById("converterTo");
  const result=document.getElementById("converterResult");
  const detail=document.getElementById("converterDetail");
  const message=document.getElementById("converterMessage");
  const raw=input.value.trim();

  message.textContent="";
  if(raw===""){
    result.textContent="—";
    detail.textContent="Enter an amount to convert.";
    return;
  }
  const value=Number(raw);
  if(!Number.isFinite(value)){
    result.textContent="—";
    detail.textContent="Please enter a valid number.";
    return;
  }

  const categoryKey=category.value;
  const units=converterUnits[categoryKey].units;
  const fromUnit=units.find(unit=>unit[0]===from.value);
  const toUnit=units.find(unit=>unit[0]===to.value);
  if(!fromUnit || !toUnit) return;

  let converted;
  if(categoryKey==="temperature"){
    converted=converterTemperature(value,from.value,to.value);
  }else{
    converted=value*fromUnit[2]/toUnit[2];
  }

  const formatted=converterFormat(converted);
  result.textContent=formatted;
  detail.textContent=converterFormat(value)+" "+fromUnit[1]+" = "+formatted+" "+toUnit[1];
}

function swapConverterUnits(){
  const from=document.getElementById("converterFrom");
  const to=document.getElementById("converterTo");
  const current=from.value;
  from.value=to.value;
  to.value=current;
  convertUnits();
}

async function copyConverterResult(){
  const value=document.getElementById("converterResult").textContent;
  const message=document.getElementById("converterMessage");
  if(!value || value==="—" || value==="Not a valid result"){
    message.textContent="There is no result to copy yet.";
    return;
  }
  try{
    await navigator.clipboard.writeText(value);
    message.textContent="Result copied to clipboard.";
  }catch(error){
    message.textContent="Copy is unavailable in this browser. You can select the result manually.";
  }
}

document.addEventListener("DOMContentLoaded",()=>{
  if(document.getElementById("converterCategory")) updateConverterUnits();
});


// STOPWATCH
let stopwatchElapsed = 0;
let stopwatchStartedAt = 0;
let stopwatchInterval = null;
let stopwatchLaps = [];
let stopwatchLastLap = 0;

function stopwatchCurrentTime(){
  return stopwatchElapsed + (stopwatchInterval ? performance.now() - stopwatchStartedAt : 0);
}

function stopwatchFormat(milliseconds){
  const totalCentiseconds = Math.floor(milliseconds / 10);
  const centiseconds = totalCentiseconds % 100;
  const totalSeconds = Math.floor(totalCentiseconds / 100);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  return String(hours).padStart(2,"0")+":"+
    String(minutes).padStart(2,"0")+":"+
    String(seconds).padStart(2,"0")+"."+String(centiseconds).padStart(2,"0");
}

function renderStopwatch(){
  const display=document.getElementById("stopwatchDisplay");
  if(!display) return;
  const formatted=stopwatchFormat(stopwatchCurrentTime());
  const parts=formatted.split(".");
  display.innerHTML=parts[0]+'<span>.'+parts[1]+'</span>';
}

function updateStopwatchControls(){
  const running=!!stopwatchInterval;
  document.getElementById("stopwatchStart").innerHTML=running?'Ⅱ <span>Pause</span>':'▶ <span>'+(stopwatchElapsed>0?'Resume':'Start')+'</span>';
  document.getElementById("stopwatchStart").classList.toggle("is-running",running);
  document.getElementById("stopwatchReset").disabled=running || stopwatchElapsed===0;
  document.getElementById("stopwatchLap").disabled=!running;
  document.getElementById("stopwatchStatus").textContent=running?"Running":stopwatchElapsed>0?"Paused":"Ready";
  document.getElementById("stopwatchStatusDot").classList.toggle("is-running",running);
}

function startStopwatch(){
  if(stopwatchInterval){
    stopwatchElapsed += performance.now()-stopwatchStartedAt;
    clearInterval(stopwatchInterval);
    stopwatchInterval=null;
    renderStopwatch();
  }else{
    stopwatchStartedAt=performance.now();
    stopwatchInterval=setInterval(renderStopwatch,30);
  }
  updateStopwatchControls();
}

function resetStopwatch(){
  if(stopwatchInterval) return;
  stopwatchElapsed=0;
  stopwatchLaps=[];
  stopwatchLastLap=0;
  document.getElementById("stopwatchLaps").innerHTML="";
  document.getElementById("stopwatchEmpty").hidden=false;
  document.getElementById("stopwatchLapCount").textContent="0 LAPS";
  renderStopwatch();
  updateStopwatchControls();
}

function recordStopwatchLap(){
  if(!stopwatchInterval) return;
  const current=stopwatchCurrentTime();
  const lapTime=current-stopwatchLastLap;
  stopwatchLastLap=current;
  stopwatchLaps.unshift({total:current,lap:lapTime});
  const list=document.getElementById("stopwatchLaps");
  const empty=document.getElementById("stopwatchEmpty");
  empty.hidden=true;
  const item=document.createElement("li");
  item.className="stopwatch-lap-item";
  const number=document.createElement("span");
  number.className="stopwatch-lap-number";
  number.textContent="Lap "+stopwatchLaps.length;
  const lap=document.createElement("strong");
  lap.textContent=stopwatchFormat(lapTime);
  const total=document.createElement("span");
  total.className="stopwatch-lap-total";
  total.textContent=stopwatchFormat(current);
  item.append(number,lap,total);
  list.prepend(item);
  document.getElementById("stopwatchLapCount").textContent=stopwatchLaps.length+" LAPS";
}


// AGE CALCULATOR
function ageDaysBetween(first,second){return Math.round((second.getTime()-first.getTime())/86400000);}
function ageDaysInMonth(year,month){return new Date(Date.UTC(year,month,0)).getUTCDate();}
function ageInitPicker(){
  const day=document.getElementById("birthDay"),year=document.getElementById("birthYear");
  if(!day||!year||year.dataset.ready==="1") return;
  for(let y=new Date().getFullYear();y>=1900;y--){const o=document.createElement("option");o.value=String(y);o.textContent=String(y);year.appendChild(o);}
  ageUpdateDayOptions();year.dataset.ready="1";ageSyncPickerTriggers();
}
function ageUpdateDayOptions(){
  const day=document.getElementById("birthDay"),month=document.getElementById("birthMonth"),year=document.getElementById("birthYear");
  if(!day||!month||!year)return;
  const previous=day.value,count=month.value?(year.value?ageDaysInMonth(+year.value,+month.value):new Date(2000,+month.value,0).getDate()):31;
  day.innerHTML='<option value="">DD</option>';
  for(let d=1;d<=count;d++){const o=document.createElement("option");o.value=String(d);o.textContent=String(d).padStart(2,"0");day.appendChild(o);}
  if(previous&&+previous<=count)day.value=previous;
}
function ageSyncPickerTriggers(){
  ["birthDay","birthMonth","birthYear"].forEach(id=>{
    const select=document.getElementById(id),value=document.getElementById(id+"Value");
    if(select&&value)value.textContent=select.value?(select.options[select.selectedIndex]?.textContent||select.value):({birthDay:"DD",birthMonth:"MM",birthYear:"YYYY"}[id]);
  });
}
function openAgePicker(id){
  const select=document.getElementById(id),layer=document.getElementById("agePickerLayer");
  if(!select||!layer)return;
  const labels={birthDay:"SELECT DAY",birthMonth:"SELECT MONTH",birthYear:"SELECT YEAR"};
  const options=Array.from(select.options).filter(o=>o.value!=="");
  const rows=options.map(o=>'<button type="button" class="age-picker-option'+(o.value===select.value?' is-selected':'')+'" data-value="'+o.value+'"><span>'+o.textContent+'</span><b>'+(o.value===select.value?'✓':'')+'</b></button>').join("");
  layer.innerHTML='<div class="age-picker-backdrop" onclick="closeAgePicker()"></div><section class="age-picker-sheet" role="dialog" aria-modal="true" aria-label="'+labels[id]+'"><div class="age-picker-handle"></div><div class="age-picker-head"><div><small>SMART TOOLS / AGE</small><h3>'+labels[id]+'</h3></div><button type="button" class="age-picker-close" onclick="closeAgePicker()" aria-label="Close">×</button></div><div class="age-picker-list">'+rows+'</div></section>';
  layer.hidden=false;document.body.classList.add("age-picker-open");
  layer.querySelectorAll(".age-picker-option").forEach(btn=>btn.addEventListener("click",()=>{
    select.value=btn.dataset.value;
    agePickerChanged();ageSyncPickerTriggers();closeAgePicker();
  }));
  const selected=layer.querySelector(".is-selected");if(selected)selected.scrollIntoView({block:"center"});
}
function closeAgePicker(){
  const layer=document.getElementById("agePickerLayer");if(layer){layer.hidden=true;layer.innerHTML="";}
  document.body.classList.remove("age-picker-open");
}
function agePickerChanged(){
  ageUpdateDayOptions();ageSyncPickerTriggers();
  const d=document.getElementById("birthDay"),m=document.getElementById("birthMonth"),y=document.getElementById("birthYear");
  document.getElementById("ageError").textContent="";document.getElementById("ageResults").hidden=true;
  if(d.value&&m.value&&y.value)calculateAge();
}
function calculateAge(){
  const d=document.getElementById("birthDay"),m=document.getElementById("birthMonth"),y=document.getElementById("birthYear");
  const error=document.getElementById("ageError"),results=document.getElementById("ageResults");
  error.textContent="";results.hidden=true;
  if(!d.value||!m.value||!y.value){error.textContent="Please select your day, month and year.";return;}
  const day=+d.value,month=+m.value,year=+y.value,birth=new Date(Date.UTC(year,month-1,day));
  const now=new Date(),today=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
  if(birth.getUTCFullYear()!==year||birth.getUTCMonth()!==month-1||birth.getUTCDate()!==day||birth>today){error.textContent="Please choose a valid date that is not in the future.";return;}
  let years=today.getUTCFullYear()-year,months=today.getUTCMonth()-(month-1),days=today.getUTCDate()-day;
  if(days<0){months--;days+=ageDaysInMonth(today.getUTCFullYear(),today.getUTCMonth());}
  if(months<0){years--;months+=12;}
  const totalDays=ageDaysBetween(birth,today);
  let nextBirthday=new Date(Date.UTC(today.getUTCFullYear(),month-1,day));
  if(nextBirthday<today)nextBirthday=new Date(Date.UTC(today.getUTCFullYear()+1,month-1,day));
  const daysToBirthday=ageDaysBetween(today,nextBirthday);
  document.getElementById("ageYears").textContent=years+" "+(years===1?"year":"years");
  document.getElementById("ageBreakdown").textContent=months+" "+(months===1?"month":"months")+" · "+days+" "+(days===1?"day":"days");
  document.getElementById("ageTotalDays").textContent=new Intl.NumberFormat("en-US").format(totalDays);
  document.getElementById("ageNextBirthday").textContent=daysToBirthday===0?"Today":new Intl.NumberFormat("en-US").format(daysToBirthday);
  document.getElementById("ageBirthdayMessage").textContent=daysToBirthday===0?"🎉 Happy Birthday! Have a wonderful day.":"Your next birthday is in "+daysToBirthday+" "+(daysToBirthday===1?"day":"days")+".";
  results.hidden=false;
}
document.addEventListener("DOMContentLoaded",ageInitPicker);


// PDF COMPRESSOR
let compressedPdfBlob=null,compressedPdfFilename="Compressed PDF.pdf",compressOriginalBytes=0;
const compressPdfInput=document.getElementById("compressPdfInput");
if(compressPdfInput){
  compressPdfInput.addEventListener("change",()=>{
    const file=compressPdfInput.files&&compressPdfInput.files[0];
    const meta=document.getElementById("compressPdfMeta");
    const button=document.getElementById("compressPdfButton");
    const message=document.getElementById("compressPdfMessage");
    const result=document.getElementById("compressResult");
    compressedPdfBlob=null;button.disabled=true;result.hidden=true;message.textContent="";
    if(!file){meta.textContent="No PDF selected";return;}
    if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")){
      meta.textContent="Please select a valid PDF file.";compressPdfInput.value="";return;
    }
    meta.textContent=file.name+" · "+formatMergeFileSize(file.size);
    compressOriginalBytes=file.size;button.disabled=false;
  });
}
document.querySelectorAll('input[name="compressQuality"]').forEach(input=>{
  input.addEventListener("change",()=>{
    document.querySelectorAll(".compress-quality-option").forEach(option=>option.classList.toggle("is-selected",option.querySelector("input").checked));
  });
});
function compressFormatSize(bytes){
  if(bytes<1024)return bytes+" B";
  if(bytes<1024*1024)return (bytes/1024).toFixed(1)+" KB";
  return (bytes/(1024*1024)).toFixed(2)+" MB";
}
async function compressPDF(){
  const file=compressPdfInput&&compressPdfInput.files&&compressPdfInput.files[0];
  const message=document.getElementById("compressPdfMessage");
  const button=document.getElementById("compressPdfButton");
  const progress=document.getElementById("compressProgress");
  const bar=document.getElementById("compressProgressBar");
  const progressText=document.getElementById("compressProgressText");
  const result=document.getElementById("compressResult");
  let filename=document.getElementById("compressPdfName").value.trim();
  message.textContent="";result.hidden=true;compressedPdfBlob=null;
  if(!file){message.textContent="Please select a PDF file first.";return;}
  if(!filename){message.textContent="Please enter an output file name.";return;}
  filename=filename.replace(/[\\/:*?"<>|]/g,"-").replace(/\.pdf$/i,"");
  if(!filename){message.textContent="Please enter a valid file name.";return;}
  if(!window.pdfjsLib||!window.jspdf){message.textContent="PDF engine could not load. Check your internet connection and try again.";return;}
  const quality=document.querySelector('input[name="compressQuality"]:checked')?.value||"medium";
  // Keep text and fine details readable; these are compression strengths, not quality grades.
  const settings={
    low:{scale:2.4,jpeg:0.94},
    medium:{scale:2.2,jpeg:0.92},
    high:{scale:2.0,jpeg:0.90}
  }[quality];
  button.disabled=true;button.textContent="Compressing…";progress.hidden=false;
  bar.style.width="0%";progressText.textContent="Opening PDF…";
  try{
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const source=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const {jsPDF}=window.jspdf;
    let output=null;
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});
    for(let pageNumber=1;pageNumber<=source.numPages;pageNumber++){
      progressText.textContent="Compressing page "+pageNumber+" of "+source.numPages+"…";
      const page=await source.getPage(pageNumber);
      const base=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:settings.scale});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
      await page.render({canvasContext:ctx,viewport}).promise;
      const image=canvas.toDataURL("image/jpeg",settings.jpeg);
      const widthMM=base.width*25.4/72,heightMM=base.height*25.4/72;
      if(!output)output=new jsPDF({orientation:widthMM>heightMM?"landscape":"portrait",unit:"mm",format:[widthMM,heightMM],compress:true});
      else output.addPage([widthMM,heightMM],widthMM>heightMM?"landscape":"portrait");
      output.addImage(image,"JPEG",0,0,widthMM,heightMM,undefined,"FAST");
      page.cleanup();
      bar.style.width=Math.round(pageNumber/source.numPages*90)+"%";
    }
    const blob=output.output("blob");
    if(blob.size>=file.size){
      message.textContent="This PDF is already highly optimized. The new version is not smaller, so no download was created.";
      result.hidden=true;
    }else{
      compressedPdfBlob=blob;compressedPdfFilename=filename+".pdf";
      document.getElementById("compressOriginalSize").textContent=compressFormatSize(file.size);
      document.getElementById("compressNewSize").textContent=compressFormatSize(blob.size);
      const percent=((file.size-blob.size)/file.size*100);
      document.getElementById("compressSaved").textContent=percent.toFixed(1)+"% smaller";
      result.hidden=false;message.textContent="✓ Your compressed PDF is ready.";
    }
    bar.style.width="100%";progressText.textContent="Finished";
    source.destroy();
  }catch(error){
    console.error("PDF compression failed:",error);
    message.textContent="Could not compress this PDF. It may be encrypted, damaged, or too large for this device.";
  }finally{
    button.disabled=!compressPdfInput.files.length;button.textContent="Compress PDF";
    setTimeout(()=>{progress.hidden=true;},900);
  }
}
function downloadCompressedPDF(){
  if(!compressedPdfBlob)return;
  const url=URL.createObjectURL(compressedPdfBlob);
  const link=document.createElement("a");link.href=url;link.download=compressedPdfFilename;
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}


// PDF TO IMAGES
let pdfImagesSourceFile=null,pdfImagesPageTotal=0,pdfImagesZipBlob=null,pdfImagesObjectUrls=[];
const pdfImagesInput=document.getElementById("pdfImagesInput");
if(pdfImagesInput){
  pdfImagesInput.addEventListener("change",async()=>{
    const file=pdfImagesInput.files&&pdfImagesInput.files[0];
    const meta=document.getElementById("pdfImagesFileMeta");
    const button=document.getElementById("pdfImagesButton");
    const info=document.getElementById("pdfImagesPageInfo");
    const range=document.getElementById("pdfImagesRange");
    const message=document.getElementById("pdfImagesMessage");
    clearPDFImagesResult();pdfImagesSourceFile=null;pdfImagesPageTotal=0;
    button.disabled=true;range.disabled=true;info.hidden=true;message.textContent="";
    if(!file){meta.textContent="No PDF selected";return;}
    if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")){
      meta.textContent="Please select a valid PDF file.";pdfImagesInput.value="";return;
    }
    meta.textContent=file.name+" · "+formatMergeFileSize(file.size);
    message.textContent="Reading PDF pages…";
    try{
      if(!window.pdfjsLib)throw new Error("PDF engine could not load.");
      pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
      pdfImagesPageTotal=doc.numPages;pdfImagesSourceFile=file;
      document.getElementById("pdfImagesPageCount").textContent=String(doc.numPages);
      info.hidden=false;range.disabled=false;button.disabled=false;
      message.textContent="PDF ready. "+doc.numPages+" page"+(doc.numPages===1?"":"s")+" found.";
      await doc.destroy();
    }catch(error){
      console.error("PDF page detection failed:",error);
      message.textContent="Could not read this PDF. It may be encrypted or damaged.";
      pdfImagesSourceFile=null;pdfImagesPageTotal=0;
    }
  });
}
function clearPDFImagesResult(){
  pdfImagesObjectUrls.forEach(url=>URL.revokeObjectURL(url));
  pdfImagesObjectUrls=[];pdfImagesZipBlob=null;
  const result=document.getElementById("pdfImagesResult");
  if(result)result.hidden=true;
  const list=document.getElementById("pdfImagesDownloadList");
  if(list)list.innerHTML="";
}
function parsePDFImagesRange(value,total){
  if(!value.trim())return Array.from({length:total},(_,i)=>i+1);
  const pages=new Set();
  for(const part of value.split(",")){
    const item=part.trim();
    if(!item)throw new Error("Please check the page range.");
    const match=item.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if(!match)throw new Error("Use a range like 1-3, 5, 8-10.");
    const start=Number(match[1]),end=Number(match[2]||match[1]);
    if(start<1||end<start||end>total)throw new Error("Page numbers must be between 1 and "+total+".");
    for(let n=start;n<=end;n++)pages.add(n);
  }
  return Array.from(pages).sort((a,b)=>a-b);
}
function pdfImagesCanvasBlob(canvas,mime,quality){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not create an image.")),mime,quality);
  });
}
async function convertPDFToImages(){
  const file=pdfImagesSourceFile;
  const message=document.getElementById("pdfImagesMessage");
  const button=document.getElementById("pdfImagesButton");
  const progress=document.getElementById("pdfImagesProgress");
  const bar=document.getElementById("pdfImagesProgressBar");
  const progressText=document.getElementById("pdfImagesProgressText");
  const result=document.getElementById("pdfImagesResult");
  let baseName=document.getElementById("pdfImagesName").value.trim();
  message.textContent="";result.hidden=true;clearPDFImagesResult();
  if(!file){message.textContent="Please select a PDF file first.";return;}
  if(!baseName){message.textContent="Please enter an output file name.";return;}
  baseName=baseName.replace(/[\\/:*?"<>|]/g,"-").replace(/\.(jpg|jpeg|png|zip)$/i,"");
  if(!baseName){message.textContent="Please enter a valid file name.";return;}
  if(!window.pdfjsLib||!window.JSZip){message.textContent="Required conversion tools could not load. Check your internet connection.";return;}
  let pages;
  try{pages=parsePDFImagesRange(document.getElementById("pdfImagesRange").value,pdfImagesPageTotal);}
  catch(error){message.textContent=error.message;return;}
  const mime=document.getElementById("pdfImagesFormat").value;
  const extension=mime==="image/png"?"png":"jpg";
  const scale=Number(document.getElementById("pdfImagesQuality").value)||2;
  const zip=new JSZip(),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});
  button.disabled=true;button.textContent="Converting…";progress.hidden=false;bar.style.width="0%";
  try{
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const source=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const downloadItems=[];
    for(let index=0;index<pages.length;index++){
      const pageNumber=pages[index];
      progressText.textContent="Converting page "+pageNumber+" ("+(index+1)+" of "+pages.length+")…";
      const page=await source.getPage(pageNumber),viewport=page.getViewport({scale});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
      await page.render({canvasContext:ctx,viewport}).promise;
      const blob=await pdfImagesCanvasBlob(canvas,mime,mime==="image/jpeg"?0.94:undefined);
      const filename=baseName+"-page-"+String(pageNumber).padStart(3,"0")+"."+extension;
      zip.file(filename,blob);downloadItems.push({filename,blob});page.cleanup();
      bar.style.width=Math.round((index+1)/pages.length*85)+"%";
    }
    await source.destroy();
    progressText.textContent="Preparing ZIP download…";
    pdfImagesZipBlob=await zip.generateAsync({type:"blob",compression:"STORE"},meta=>{
      bar.style.width=(85+Math.round(meta.percent*.15))+"%";
    });
    downloadItems.forEach(item=>{
      const url=URL.createObjectURL(item.blob);pdfImagesObjectUrls.push(url);
      const link=document.createElement("a");link.href=url;link.download=item.filename;
      link.className="pdf-images-file-link";link.textContent="↓ "+item.filename;
      document.getElementById("pdfImagesDownloadList").appendChild(link);
    });
    document.getElementById("pdfImagesResultMeta").textContent=downloadItems.length+" image"+(downloadItems.length===1?"":"s")+" created · "+extension.toUpperCase()+" · "+scale+"× resolution";
    result.hidden=false;message.textContent="✓ Your images are ready to download.";
    bar.style.width="100%";progressText.textContent="Finished";
  }catch(error){
    console.error("PDF to images failed:",error);
    message.textContent="Could not convert this PDF. Try fewer pages or a lower image resolution.";
    clearPDFImagesResult();
  }finally{
    button.disabled=!pdfImagesSourceFile;button.textContent="Convert to Images";
    setTimeout(()=>{progress.hidden=true;},900);canvas.width=1;canvas.height=1;
  }
}
function downloadPDFImagesZip(){
  if(!pdfImagesZipBlob)return;
  const name=(document.getElementById("pdfImagesName").value.trim()||"PDF Images").replace(/[\\/:*?"<>|]/g,"-").replace(/\.(jpg|jpeg|png|zip)$/i,"");
  const url=URL.createObjectURL(pdfImagesZipBlob);
  const link=document.createElement("a");link.href=url;link.download=name+".zip";
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2500);
}


// IMAGE COMPRESSOR
let imageCompressFiles=[],imageCompressZipBlob=null,imageCompressUrls=[];
const imageCompressInput=document.getElementById("imageCompressInput");
const imageCompressQuality=document.getElementById("imageCompressQuality");

function isSupportedImageFile(file){
  const name=(file.name||"").toLowerCase();
  return ["image/jpeg","image/png","image/webp"].includes((file.type||"").toLowerCase())
    || /\.(jpe?g|png|webp)$/.test(name);
}
if(imageCompressInput){
  imageCompressInput.addEventListener("change",()=>{
    clearCompressedImageResults();
    const selected=Array.from(imageCompressInput.files||[]);
    const valid=selected.filter(isSupportedImageFile);
    imageCompressFiles=valid.slice(0,20);
    const meta=document.getElementById("imageCompressFileMeta");
    const button=document.getElementById("imageCompressButton");
    const message=document.getElementById("imageCompressMessage");
    meta.textContent=imageCompressFiles.length
      ?imageCompressFiles.length+" image"+(imageCompressFiles.length===1?"":"s")+" selected · "+formatMergeFileSize(imageCompressFiles.reduce((sum,file)=>sum+file.size,0))
      :"No supported images selected";
    button.disabled=!imageCompressFiles.length;
    message.textContent=valid.length>20
      ?"Only the first 20 images were selected."
      :valid.length!==selected.length
        ?"Some unsupported files were skipped. JPG, PNG and WebP are supported."
        :"";
  });
}
if(imageCompressQuality){
  imageCompressQuality.addEventListener("input",()=>{
    document.getElementById("imageCompressQualityValue").textContent=Number(imageCompressQuality.value)+"%";
    updateImageCompressQualityNote();
  });
}
document.getElementById("imageCompressFormat")?.addEventListener("change",updateImageCompressQualityNote);

function updateImageCompressQualityNote(){
  const format=document.getElementById("imageCompressFormat").value;
  const quality=Number(document.getElementById("imageCompressQuality").value);
  document.getElementById("imageCompressQualityNote").textContent=format==="image/png"
    ?"PNG is lossless; the quality slider does not affect it. Original dimensions are preserved."
    :quality+"% quality · "+(quality>=90?"Prioritizes detail and clarity.":quality>=80?"Balances file size and clarity.":"Stronger compression may soften fine details.")+" Original dimensions are preserved.";
}
function clearCompressedImageResults(){
  imageCompressUrls.forEach(url=>URL.revokeObjectURL(url));
  imageCompressUrls=[];
  imageCompressZipBlob=null;
  const result=document.getElementById("imageCompressResult");
  if(result)result.hidden=true;
  const list=document.getElementById("imageCompressDownloadList");
  if(list)list.innerHTML="";
}
function loadImageForCompression(file){
  return new Promise((resolve,reject)=>{
    if(typeof createImageBitmap==="function"){
      createImageBitmap(file,{imageOrientation:"from-image"})
        .then(bitmap=>resolve({source:bitmap,width:bitmap.width,height:bitmap.height,cleanup:()=>bitmap.close()}))
        .catch(()=>loadImageElement(file).then(resolve,reject));
    }else loadImageElement(file).then(resolve,reject);
  });
}
function loadImageElement(file){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>resolve({source:img,width:img.naturalWidth,height:img.naturalHeight,cleanup:()=>URL.revokeObjectURL(url)});
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not read "+file.name+". Try another image."));};
    img.src=url;
  });
}
function imageCanvasToBlob(canvas,mime,quality){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("This image could not be exported. Try JPG or WebP.")),mime,quality);
  });
}
async function compressSelectedImages(){
  const button=document.getElementById("imageCompressButton");
  const progress=document.getElementById("imageCompressProgress");
  const bar=document.getElementById("imageCompressProgressBar");
  const progressText=document.getElementById("imageCompressProgressText");
  const result=document.getElementById("imageCompressResult");
  const message=document.getElementById("imageCompressMessage");
  if(!imageCompressFiles.length){message.textContent="Please select one or more images first.";return;}
  clearCompressedImageResults();
  message.textContent="";
  const format=document.getElementById("imageCompressFormat").value;
  const quality=Number(document.getElementById("imageCompressQuality").value)/100;
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d",{alpha:format!=="image/jpeg"});
  if(!ctx){message.textContent="This browser could not start image processing.";return;}
  const zip=window.JSZip?new JSZip():null;
  const outputs=[];
  const totalOriginal=imageCompressFiles.reduce((sum,file)=>sum+file.size,0);
  const nameCounts={};
  button.disabled=true;
  button.textContent="Compressing…";
  progress.hidden=false;
  bar.style.width="0%";
  try{
    for(let index=0;index<imageCompressFiles.length;index++){
      const file=imageCompressFiles[index];
      progressText.textContent="Processing "+file.name+" ("+(index+1)+" of "+imageCompressFiles.length+")…";
      const image=await loadImageForCompression(file);
      let blob;
      try{
        if(!image.width||!image.height||image.width*image.height>50000000){
          throw new Error(file.name+" is too large to process safely. Try a smaller image.");
        }
        canvas.width=image.width;
        canvas.height=image.height;
        if(format==="image/jpeg"){
          ctx.fillStyle="#ffffff";
          ctx.fillRect(0,0,canvas.width,canvas.height);
        }else{
          ctx.clearRect(0,0,canvas.width,canvas.height);
        }
        ctx.drawImage(image.source,0,0,image.width,image.height);
        blob=await imageCanvasToBlob(canvas,format,format==="image/png"?undefined:quality);
      }finally{
        image.cleanup();
      }
      if(blob.type!==format){
        throw new Error("Your browser cannot export "+format.split("/")[1].toUpperCase()+" images. Choose JPG or PNG instead.");
      }
      const ext=format==="image/jpeg"?"jpg":format==="image/png"?"png":"webp";
      const originalBase=(file.name||"image").replace(/\.[^.]+$/,"").replace(/[\\/:*?"<>|]/g,"-")||"image";
      nameCounts[originalBase]=(nameCounts[originalBase]||0)+1;
      const suffix=nameCounts[originalBase]>1?"-"+nameCounts[originalBase]:"";
      const filename=originalBase+suffix+"-compressed."+ext;
      outputs.push({filename,blob,originalSize:file.size,width:image.width,height:image.height});
      if(zip)zip.file(filename,blob);
      bar.style.width=Math.round((index+1)/imageCompressFiles.length*(zip?85:100))+"%";
    }
    if(zip){
      progressText.textContent="Preparing ZIP download…";
      imageCompressZipBlob=await zip.generateAsync({type:"blob",compression:"STORE"},meta=>{
        bar.style.width=(85+Math.round(meta.percent*.15))+"%";
      });
    }
    const list=document.getElementById("imageCompressDownloadList");
    let totalOutput=0;
    outputs.forEach(item=>{
      totalOutput+=item.blob.size;
      const row=document.createElement("div");
      row.className="image-compress-file-row";
      const details=document.createElement("div");
      details.className="image-compress-file-details";
      const title=document.createElement("strong");
      title.textContent=item.filename;
      const stats=document.createElement("small");
      const delta=item.originalSize?Math.round((1-item.blob.size/item.originalSize)*100):0;
      stats.textContent=formatMergeFileSize(item.originalSize)+" → "+formatMergeFileSize(item.blob.size)+" · "+item.width+"×"+item.height+(delta>0?" · "+delta+"% smaller":delta<0?" · "+Math.abs(delta)+"% larger":" · same size");
      details.append(title,stats);
      const link=document.createElement("a");
      link.className="image-compress-file-link";
      link.href=URL.createObjectURL(item.blob);
      imageCompressUrls.push(link.href);
      link.download=item.filename;
      link.textContent="↓ Download";
      row.append(details,link);
      list.appendChild(row);
    });
    const saved=totalOriginal-totalOutput;
    const savedPercent=totalOriginal?Math.round(saved/totalOriginal*100):0;
    document.getElementById("imageCompressSummary").textContent=outputs.length+" image"+(outputs.length===1?"":"s")+" · "+formatMergeFileSize(totalOriginal)+" → "+formatMergeFileSize(totalOutput);
    document.getElementById("imageCompressSaved").textContent=saved>0?savedPercent+"% smaller":saved<0?Math.abs(savedPercent)+"% larger":"No size change";
    document.getElementById("imageCompressZipButton").hidden=!zip;
    result.hidden=false;
    bar.style.width="100%";
    progressText.textContent="Finished";
    message.textContent=saved>0?"✓ Compression complete. Your images are ready.": "✓ Converted images are ready. These files were already well optimized, so the size did not decrease.";
  }catch(error){
    console.error("Image compression failed:",error);
    message.textContent=error.message||"Could not process these images. Try fewer or smaller files.";
    clearCompressedImageResults();
  }finally{
    button.disabled=!imageCompressFiles.length;
    button.textContent="Compress Images";
    setTimeout(()=>{progress.hidden=true;},1000);
    canvas.width=1;
    canvas.height=1;
  }
}
function downloadCompressedImagesZip(){
  if(!imageCompressZipBlob)return;
  const url=URL.createObjectURL(imageCompressZipBlob);
  const link=document.createElement("a");
  link.href=url;
  link.download="Compressed-Images.zip";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2500);
}

// IMAGE RESIZER
let imageResizeFiles=[],imageResizeZipBlob=null,imageResizeUrls=[],imageResizeFirstDimensions=null,imageResizeLastEdited="width";
const imageResizeInput=document.getElementById("imageResizeInput"),imageResizeWidth=document.getElementById("imageResizeWidth"),imageResizeHeight=document.getElementById("imageResizeHeight"),imageResizeLock=document.getElementById("imageResizeLock");
function imageResizeSupported(f){return ["image/jpeg","image/png","image/webp"].includes((f.type||"").toLowerCase())||/\.(jpe?g|png|webp)$/i.test(f.name||"");}
function clearResizedImageResults(){imageResizeUrls.forEach(u=>URL.revokeObjectURL(u));imageResizeUrls=[];imageResizeZipBlob=null;const r=document.getElementById("imageResizeResult");if(r)r.hidden=true;const l=document.getElementById("imageResizeDownloadList");if(l)l.innerHTML="";}
function imageResizeSetDimensions(w,h){imageResizeWidth.value=w;imageResizeHeight.value=h;}
function imageResizeUpdateHint(){const h=document.getElementById("imageResizeHint");h.textContent=imageResizeFirstDimensions?"Original: "+imageResizeFirstDimensions.width+" × "+imageResizeFirstDimensions.height+" px · "+(imageResizeLock.getAttribute("aria-pressed")==="true"?"Aspect ratio locked":"Custom proportions"):"Select an image to load its original dimensions. Aspect ratio is locked.";}
function imageResizeUpdateQuality(){const f=document.getElementById("imageResizeFormat").value,q=Number(document.getElementById("imageResizeQuality").value);document.getElementById("imageResizeQualityValue").textContent=q+"%";document.getElementById("imageResizeQualityNote").textContent=f==="image/png"?"PNG is lossless; the quality slider does not affect it.":"Higher quality keeps more fine detail. Output format: "+f.split("/")[1].toUpperCase()+".";}
function imageResizeReadDimensions(file){return new Promise((resolve,reject)=>{if(typeof createImageBitmap==="function"){createImageBitmap(file,{imageOrientation:"from-image"}).then(b=>resolve({width:b.width,height:b.height,cleanup:()=>b.close()})).catch(()=>imageResizeReadWithElement(file).then(resolve,reject));}else imageResizeReadWithElement(file).then(resolve,reject);});}
function imageResizeReadWithElement(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>resolve({width:i.naturalWidth,height:i.naturalHeight,cleanup:()=>URL.revokeObjectURL(u)});i.onerror=()=>{URL.revokeObjectURL(u);reject(new Error("Could not read "+file.name));};i.src=u;});}
if(imageResizeInput)imageResizeInput.addEventListener("change",async()=>{clearResizedImageResults();const chosen=Array.from(imageResizeInput.files||[]);imageResizeFiles=chosen.filter(imageResizeSupported).slice(0,20);const meta=document.getElementById("imageResizeFileMeta"),btn=document.getElementById("imageResizeButton");meta.textContent=imageResizeFiles.length?imageResizeFiles.length+" image"+(imageResizeFiles.length===1?"":"s")+" selected · "+formatMergeFileSize(imageResizeFiles.reduce((s,f)=>s+f.size,0)):"No supported images selected";btn.disabled=!imageResizeFiles.length;if(!imageResizeFiles.length){imageResizeFirstDimensions=null;imageResizeUpdateHint();return;}document.getElementById("imageResizeMessage").textContent=chosen.length>20?"Only the first 20 images were selected.":chosen.length!==imageResizeFiles.length?"Some unsupported files were skipped. JPG, PNG and WebP are supported.":"";try{const d=await imageResizeReadDimensions(imageResizeFiles[0]);try{imageResizeFirstDimensions={width:d.width,height:d.height};imageResizeSetDimensions(d.width,d.height);document.querySelectorAll(".image-resize-preset").forEach(b=>b.classList.toggle("active",b.dataset.scale==="1"));imageResizeUpdateHint();}finally{d.cleanup();}}catch(e){document.getElementById("imageResizeMessage").textContent=e.message;}});
document.querySelectorAll(".image-resize-preset").forEach(b=>b.addEventListener("click",()=>{if(!imageResizeFirstDimensions)return;const s=Number(b.dataset.scale);imageResizeSetDimensions(Math.max(1,Math.round(imageResizeFirstDimensions.width*s)),Math.max(1,Math.round(imageResizeFirstDimensions.height*s)));document.querySelectorAll(".image-resize-preset").forEach(x=>x.classList.toggle("active",x===b));}));
imageResizeWidth?.addEventListener("input",()=>{imageResizeLastEdited="width";document.querySelectorAll(".image-resize-preset").forEach(b=>b.classList.remove("active"));if(imageResizeLock.getAttribute("aria-pressed")==="true"&&imageResizeFirstDimensions){const w=Number(imageResizeWidth.value);if(w>0)imageResizeHeight.value=Math.max(1,Math.round(w*imageResizeFirstDimensions.height/imageResizeFirstDimensions.width));}});
imageResizeHeight?.addEventListener("input",()=>{imageResizeLastEdited="height";document.querySelectorAll(".image-resize-preset").forEach(b=>b.classList.remove("active"));if(imageResizeLock.getAttribute("aria-pressed")==="true"&&imageResizeFirstDimensions){const h=Number(imageResizeHeight.value);if(h>0)imageResizeWidth.value=Math.max(1,Math.round(h*imageResizeFirstDimensions.width/imageResizeFirstDimensions.height));}});
imageResizeLock?.addEventListener("click",()=>{const locked=imageResizeLock.getAttribute("aria-pressed")!=="true";imageResizeLock.setAttribute("aria-pressed",String(locked));imageResizeLock.classList.toggle("active",locked);imageResizeLock.textContent=locked?"🔗":"⛓";if(locked&&imageResizeFirstDimensions){if(imageResizeLastEdited==="height"){const h=Number(imageResizeHeight.value);if(h>0)imageResizeWidth.value=Math.max(1,Math.round(h*imageResizeFirstDimensions.width/imageResizeFirstDimensions.height));}else{const w=Number(imageResizeWidth.value);if(w>0)imageResizeHeight.value=Math.max(1,Math.round(w*imageResizeFirstDimensions.height/imageResizeFirstDimensions.width));}}imageResizeUpdateHint();});
document.getElementById("imageResizeQuality")?.addEventListener("input",imageResizeUpdateQuality);document.getElementById("imageResizeFormat")?.addEventListener("change",imageResizeUpdateQuality);
async function imageResizeLoadSource(file){
 if(typeof createImageBitmap==="function"){
  try{
   const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
   return {source:bitmap,width:bitmap.width,height:bitmap.height,cleanup:()=>bitmap.close()};
  }catch(error){
   console.warn("ImageBitmap decode unavailable; trying browser image decoder:",error);
  }
 }
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>resolve({source:img,width:img.naturalWidth,height:img.naturalHeight,cleanup:()=>URL.revokeObjectURL(url)});
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not open "+file.name+". The file may be damaged or use an unsupported WebP encoding."));};
  img.src=url;
 });
}
async function resizeSelectedImages(){
 const btn=document.getElementById("imageResizeButton"),progress=document.getElementById("imageResizeProgress"),bar=document.getElementById("imageResizeProgressBar"),pt=document.getElementById("imageResizeProgressText"),msg=document.getElementById("imageResizeMessage");
 if(!imageResizeFiles.length){msg.textContent="Please select images first.";return;}
 const tw=Number(imageResizeWidth.value),th=Number(imageResizeHeight.value);
 if(!Number.isInteger(tw)||!Number.isInteger(th)||tw<1||th<1||tw>12000||th>12000){msg.textContent="Enter valid width and height from 1 to 12,000 pixels.";return;}
 if(tw*th>50000000){msg.textContent="These dimensions are too large to process safely. Choose smaller dimensions.";return;}
 clearResizedImageResults();msg.textContent="";
 const format=document.getElementById("imageResizeFormat").value,q=Number(document.getElementById("imageResizeQuality").value)/100,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:format!=="image/jpeg"});
 if(!ctx){msg.textContent="This browser could not start image processing.";return;}
 const zip=window.JSZip?new JSZip():null,outputs=[],names={};
 btn.disabled=true;btn.textContent="Resizing…";progress.hidden=false;bar.style.width="0%";
 try{
  for(let n=0;n<imageResizeFiles.length;n++){
   const file=imageResizeFiles[n];
   pt.textContent="Resizing "+file.name+" ("+(n+1)+" of "+imageResizeFiles.length+")…";
   const image=await imageResizeLoadSource(file);
   try{
    if(!image.width||!image.height||image.width*image.height>50000000)throw new Error(file.name+" is too large to process safely.");
    canvas.width=tw;canvas.height=th;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    if(format==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,tw,th);}else ctx.clearRect(0,0,tw,th);
    const scale=Math.min(tw/image.width,th/image.height),drawW=Math.round(image.width*scale),drawH=Math.round(image.height*scale),offsetX=Math.round((tw-drawW)/2),offsetY=Math.round((th-drawH)/2);
    ctx.drawImage(image.source,offsetX,offsetY,drawW,drawH);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Could not export "+file.name+". Try another output format.")),format,format==="image/png"?undefined:q));
    if(blob.type!==format)throw new Error("Your browser cannot export this format. Choose JPG or PNG.");
    const ext=format==="image/jpeg"?"jpg":format==="image/png"?"png":"webp",base=(file.name||"image").replace(/\.[^.]+$/,"").replace(/[\\/:*?"<>|]/g,"-")||"image";
    names[base]=(names[base]||0)+1;
    const filename=base+(names[base]>1?"-"+names[base]:"")+"-"+tw+"x"+th+"."+ext;
    outputs.push({filename,blob});if(zip)zip.file(filename,blob);
   }finally{image.cleanup();}
   bar.style.width=Math.round((n+1)/imageResizeFiles.length*(zip?85:100))+"%";
  }
  if(zip){pt.textContent="Preparing ZIP download…";imageResizeZipBlob=await zip.generateAsync({type:"blob",compression:"STORE"},m=>bar.style.width=(85+Math.round(m.percent*.15))+"%");}
  const list=document.getElementById("imageResizeDownloadList");let total=0;
  outputs.forEach(o=>{total+=o.blob.size;const row=document.createElement("div");row.className="image-resize-file-row";const details=document.createElement("div");details.className="image-resize-file-details";const title=document.createElement("strong");title.textContent=o.filename;const stats=document.createElement("small");stats.textContent=tw+" × "+th+" px · "+formatMergeFileSize(o.blob.size);details.append(title,stats);const link=document.createElement("a");link.className="image-resize-file-link";link.href=URL.createObjectURL(o.blob);imageResizeUrls.push(link.href);link.download=o.filename;link.textContent="↓ Download";row.append(details,link);list.appendChild(row);});
  document.getElementById("imageResizeSummary").textContent=outputs.length+" image"+(outputs.length===1?"":"s")+" · "+tw+" × "+th+" px · "+formatMergeFileSize(total);
  document.getElementById("imageResizeZipButton").hidden=!zip;document.getElementById("imageResizeResult").hidden=false;bar.style.width="100%";pt.textContent="Finished";animateSuccessMessage(msg,"✓ All images resized successfully.");
 }catch(e){console.error("Image resize failed:",e);msg.textContent=e.message||"Could not resize these images. Try smaller files or dimensions.";clearResizedImageResults();}
 finally{btn.disabled=!imageResizeFiles.length;btn.textContent="Resize Images";setTimeout(()=>{progress.hidden=true;},1000);canvas.width=1;canvas.height=1;}
}
function downloadResizedImagesZip(){if(!imageResizeZipBlob)return;const u=URL.createObjectURL(imageResizeZipBlob),a=document.createElement("a");a.href=u;a.download="Resized-Images.zip";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2500);}
imageResizeUpdateQuality();

 
// COLOR STUDIO
(()=>{
const $=id=>document.getElementById(id),canvas=$("colorSpectrum");
if(!canvas)return;
const ctx=canvas.getContext("2d"),hue=$("colorHue"),hexInput=$("colorHexInput");
let hsv={h:140,s:.76,v:.64},current="#16A34A",activeHarmony="complementary",dragging=false;
const storage={get(k){try{return JSON.parse(localStorage.getItem("smartToolsColor_"+k)||"[]")}catch(e){return[]}},set(k,v){try{localStorage.setItem("smartToolsColor_"+k,JSON.stringify(v))}catch(e){}}};
function hsvToHex({h,s,v}){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c/2;let a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return "#"+a.map(n=>Math.round((n+m)*255).toString(16).padStart(2,"0")).join("").toUpperCase();}
function hexToHsv(hex){const n=hex.slice(1),r=parseInt(n.slice(0,2),16)/255,g=parseInt(n.slice(2,4),16)/255,b=parseInt(n.slice(4,6),16)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0;if(delta){if(max===r)h=60*(((g-b)/delta)%6);else if(max===g)h=60*((b-r)/delta+2);else h=60*((r-g)/delta+4);}if(h<0)h+=360;return{h,s:max?delta/max:0,v:max};}
function rgb(hex){const n=hex.slice(1);return[0,2,4].map(i=>parseInt(n.slice(i,i+2),16));}
function hsl(hex){const [r,g,b]=rgb(hex).map(n=>n/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));if(max===r)h=60*(((g-b)/d)%6);else if(max===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);}if(h<0)h+=360;return "hsl("+Math.round(h)+", "+Math.round(s*100)+"%, "+Math.round(l*100)+"%)";}
function drawSpectrum(){const w=canvas.width,hh=canvas.height;ctx.clearRect(0,0,w,hh);ctx.fillStyle="hsl("+hsv.h+", 100%, 50%)";ctx.fillRect(0,0,w,hh);let g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,"#fff");g.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,hh);g=ctx.createLinearGradient(0,0,0,hh);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"#000");ctx.fillStyle=g;ctx.fillRect(0,0,w,hh);$("colorSpectrumMarker").style.left=(hsv.s*100)+"%";$("colorSpectrumMarker").style.top=((1-hsv.v)*100)+"%";}
function contrast(hex,against){const lum=c=>{const v=c/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};const [r,g,b]=rgb(hex).map(lum),L=.2126*r+.7152*g+.0722*b;return ((Math.max(L,against)+.05)/(Math.min(L,against)+.05)).toFixed(2)+":1";}
function updateColor(addRecent=true){current=hsvToHex(hsv);const [r,g,b]=rgb(current);hexInput.value=current;$("colorPickerHex").textContent=current;$("colorPickerRgb").textContent="rgb("+r+", "+g+", "+b+")";$("colorPickerHsl").textContent=hsl(current);$("colorPickerPreview").style.background=current;$("colorContrastPreview").style.background=current;$("contrastWhite").textContent="On white: "+contrast(current,1);$("contrastBlack").textContent="On black: "+contrast(current,0);drawSpectrum();renderHarmony();if(addRecent)pushRecent(current);}
function setHex(value){if(!/^#[0-9a-fA-F]{6}$/.test(value))return false;hsv=hexToHsv(value.toUpperCase());hue.value=Math.round(hsv.h);updateColor();return true;}
function setSpectrumPoint(e){const rect=canvas.getBoundingClientRect();hsv.s=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));hsv.v=1-Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));updateColor();}
function pushRecent(hex){let a=storage.get("recent").filter(x=>x!==hex);a.unshift(hex);storage.set("recent",a.slice(0,8));renderSwatches("recent");}
function renderSwatches(type){const id=type==="favorites"?"colorFavorites":"colorRecent",arr=storage.get(type),box=$(id);box.innerHTML="";if(!arr.length){box.innerHTML='<p class="color-empty">'+(type==="favorites"?"No saved colors yet.":"Your recent colors will appear here.")+"</p>";return;}arr.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="color-mini-swatch";b.style.background=c;b.title=c;b.setAttribute("aria-label","Select "+c);b.addEventListener("click",()=>setHex(c));if(type==="favorites"){const x=document.createElement("span");x.textContent="×";x.className="color-remove-favorite";x.addEventListener("click",e=>{e.stopPropagation();storage.set(type,storage.get(type).filter(v=>v!==c));renderSwatches(type);});b.append(x);}box.append(b);});}
function renderHarmony(){const [r,g,b]=rgb(current);const base=hexToHsv(current),offsets=activeHarmony==="complementary"?[0,180]:activeHarmony==="analogous"?[-30,0,30]:activeHarmony==="triadic"?[0,120,240]:[0,0,0,0,0];const colors=offsets.map((o,i)=>{let v={...base,h:(base.h+o+360)%360};if(activeHarmony==="monochromatic"){v.s=Math.max(.12,base.s);v.v=[.25,.4,.58,.76,1][i];}return hsvToHex(v);});const box=$("colorHarmonyPalette");box.innerHTML="";colors.forEach(c=>{const item=document.createElement("button");item.type="button";item.className="color-palette-chip";item.style.background=c;item.title=c;item.innerHTML='<span>'+c+'</span>';item.addEventListener("click",()=>setHex(c));box.append(item);});}
canvas.addEventListener("pointerdown",e=>{dragging=true;canvas.setPointerCapture(e.pointerId);setSpectrumPoint(e);});canvas.addEventListener("pointermove",e=>{if(dragging)setSpectrumPoint(e);});canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
canvas.addEventListener("keydown",e=>{let step=e.shiftKey ? 0.1 : 0.02;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();if(e.key==="ArrowUp")hsv.v=Math.min(1,hsv.v+step);if(e.key==="ArrowDown")hsv.v=Math.max(0,hsv.v-step);if(e.key==="ArrowRight")hsv.s=Math.min(1,hsv.s+step);if(e.key==="ArrowLeft")hsv.s=Math.max(0,hsv.s-step);updateColor();}});
hue.addEventListener("input",()=>{hsv.h=Number(hue.value);updateColor();});
hexInput.addEventListener("change",()=>{if(!setHex(hexInput.value.trim())){$("colorPickerMessage").textContent="Enter a valid HEX code, like #16A34A.";hexInput.value=current;}else $("colorPickerMessage").textContent="";});
$("colorRandom").addEventListener("click",()=>{hsv={h:Math.floor(Math.random()*360),s:.55+Math.random()*.45,v:.65+Math.random()*.35};hue.value=hsv.h;updateColor();});
$("colorSaveFavorite").addEventListener("click",()=>{let a=storage.get("favorites");if(!a.includes(current)){a.unshift(current);storage.set("favorites",a.slice(0,24));renderSwatches("favorites");$("colorPickerMessage").textContent=current+" saved to favorites.";}else $("colorPickerMessage").textContent="This color is already saved.";});
$("colorHarmonyTabs").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{activeHarmony=b.dataset.harmony;$("colorHarmonyTabs").querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b));renderHarmony();}));
document.querySelectorAll("#color-picker [data-copy]").forEach(b=>b.addEventListener("click",async()=>{const key=b.dataset.copy,value=key==="hex"?current:key==="rgb"?$("colorPickerRgb").textContent:$("colorPickerHsl").textContent;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);else{const t=document.createElement("textarea");t.value=value;document.body.append(t);t.select();if(!document.execCommand("copy"))throw Error();t.remove();}$("colorPickerMessage").textContent="✓ "+key.toUpperCase()+" copied.";b.textContent="Copied";setTimeout(()=>b.textContent="Copy",1100);}catch(e){$("colorPickerMessage").textContent="Copy unavailable. Select the code manually.";}}));
$("colorEyeDropper").addEventListener("click",async()=>{const msg=$("colorPickerMessage");if(!window.EyeDropper){msg.textContent="Screen color picker is not supported in this browser. Use the spectrum above.";return;}try{const result=await new EyeDropper().open();setHex(result.sRGBHex);msg.textContent="✓ Screen color picked.";}catch(e){if(e.name!=="AbortError")msg.textContent="Could not pick that screen color."; }});
hue.value=hsv.h;renderSwatches("favorites");renderSwatches("recent");updateColor(false);
})();

// IMAGE TEXT EDITOR — browser-local OCR and canvas editing
(()=>{
const $=id=>document.getElementById(id);
const input=$("imageTextInput"),canvas=$("imageTextCanvas");
if(!input||!canvas)return;
const ctx=canvas.getContext("2d",{willReadFrequently:true});
let sourceImage=null,sourceUrl="",detected=[],selected=-1,overlays=[],history=[],worker=null,dragIndex=-1,dragOffset={x:0,y:0};const baseCanvas=document.createElement("canvas"),baseCtx=baseCanvas.getContext("2d",{willReadFrequently:true});
const btnDetect=$("imageTextDetect"),btnAdd=$("imageTextAdd"),btnReplace=$("imageTextReplace"),btnRemove=$("imageTextRemove"),btnUndo=$("imageTextUndo"),btnReset=$("imageTextReset");
function saveHistory(){history.push({image:canvas.toDataURL("image/png"),overlays:JSON.parse(JSON.stringify(overlays))});if(history.length>20)history.shift();btnUndo.disabled=!history.length;}
function restoreState(state){const im=new Image();im.onload=()=>{canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0);overlays=state.overlays||[];drawOverlays();};im.src=state.image;}
function drawOverlays(){overlays.forEach(o=>{ctx.save();ctx.font=o.size+"px "+o.font;ctx.fillStyle=o.color;ctx.textBaseline="top";ctx.shadowColor="rgba(255,255,255,.18)";ctx.shadowBlur=1;String(o.text).split("\n").forEach((line,i)=>ctx.fillText(line,o.x,o.y+i*o.size*1.25));ctx.restore();});}
function renderDetected(){const list=$("imageTextDetectedList");list.innerHTML="";$("imageTextDetectedCount").textContent=detected.length+" items";if(!detected.length){list.innerHTML='<p class="image-text-empty">No text detected. Try a clearer image.</p>';return;}detected.forEach((item,i)=>{const b=document.createElement("button");b.type="button";b.className="image-text-detected-item"+(i===selected?" active":"");b.textContent=(i+1)+". "+item.text;b.addEventListener("click",()=>selectDetected(i));list.appendChild(b);});}
function drawSelection(){if(selected<0||!detected[selected])return;const b=detected[selected].bbox;ctx.save();ctx.strokeStyle="#16a34a";ctx.lineWidth=Math.max(2,canvas.width/500);ctx.setLineDash([7,5]);ctx.strokeRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);ctx.restore();}
function selectDetected(i){selected=i;renderCanvas();$("imageTextValue").value=detected[i]?.text||"";btnReplace.disabled=false;btnRemove.disabled=false;renderDetected();}
function renderCanvas(){if(!sourceImage)return;canvas.width=baseCanvas.width;canvas.height=baseCanvas.height;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(baseCanvas,0,0);drawOverlays();drawSelection();}
function loadImage(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>resolve({im,url:u});im.onerror=()=>{URL.revokeObjectURL(u);reject(new Error("Could not open this image."));};im.src=u;});}
input.addEventListener("change",async()=>{const file=input.files?.[0];if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)){ $("imageTextMessage").textContent="Choose a JPG, PNG or WebP image.";return;}try{const loaded=await loadImage(file);if(sourceUrl)URL.revokeObjectURL(sourceUrl);sourceImage=loaded.im;sourceUrl=loaded.url;canvas.width=sourceImage.naturalWidth;canvas.height=sourceImage.naturalHeight;if(canvas.width*canvas.height>40000000)throw new Error("This image is too large to edit safely. Choose a smaller image.");baseCanvas.width=canvas.width;baseCanvas.height=canvas.height;baseCtx.clearRect(0,0,baseCanvas.width,baseCanvas.height);baseCtx.drawImage(sourceImage,0,0);ctx.drawImage(baseCanvas,0,0);detected=[];selected=-1;overlays=[];history=[];btnUndo.disabled=true;btnDetect.disabled=false;btnAdd.disabled=false;btnReplace.disabled=true;btnRemove.disabled=true;$("imageTextWorkspace").hidden=false;$("imageTextFileMeta").textContent=file.name+" · "+sourceImage.naturalWidth+" × "+sourceImage.naturalHeight+" px";$("imageTextMessage").textContent="Image ready. Run text detection to find Bangla and English text.";$("imageTextDetectedList").innerHTML='<p class="image-text-empty">Run text detection to find text in this image.</p>';renderDetected();}catch(e){$("imageTextMessage").textContent=e.message;}});

btnDetect.addEventListener("click",async()=>{if(!sourceImage)return;if(!window.Tesseract){$("imageTextMessage").textContent="OCR library could not load. Check your internet connection and reload.";return;}const progress=$("imageTextProgress"),bar=$("imageTextProgressBar"),status=$("imageTextProgressText");progress.hidden=false;btnDetect.disabled=true;$("imageTextMessage").textContent="";try{if(!worker){worker=await Tesseract.createWorker("eng+ben",1,{langPath:"https://tessdata.projectnaptha.com/4.0.0",logger:m=>{if(m.status)status.textContent=m.status.replace(/_/g," ")+"…";if(m.progress)bar.style.width=Math.round(m.progress*100)+"%";}});}const result=await worker.recognize(baseCanvas);detected=(result.data.lines||[]).filter(x=>x.text?.trim()&&x.confidence>20).map(x=>({text:x.text.trim(),bbox:x.bbox}));selected=-1;btnReplace.disabled=true;btnRemove.disabled=true;renderDetected();renderCanvas();$("imageTextMessage").textContent=detected.length?"✓ "+detected.length+" text areas detected. Select one to edit.":"No readable text found. Try a sharper image.";status.textContent="Detection complete";bar.style.width="100%";}catch(e){console.error(e);$("imageTextMessage").textContent="Text detection failed. Check your connection and try again.";}finally{btnDetect.disabled=false;setTimeout(()=>progress.hidden=true,900);}});
function averageBorderColor(b){const pad=Math.max(3,Math.round(Math.min(b.x1-b.x0,b.y1-b.y0)*.18)),x0=Math.max(0,Math.floor(b.x0-pad)),y0=Math.max(0,Math.floor(b.y0-pad)),x1=Math.min(canvas.width,Math.ceil(b.x1+pad)),y1=Math.min(canvas.height,Math.ceil(b.y1+pad)),w=x1-x0,h=y1-y0,data=ctx.getImageData(x0,y0,w,h).data;let r=0,g=0,bl=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(x>pad&&x<w-pad&&y>pad&&y<h-pad)continue;const k=(y*w+x)*4;r+=data[k];g+=data[k+1];bl+=data[k+2];n++;}return "rgb("+Math.round(r/n)+","+Math.round(g/n)+","+Math.round(bl/n)+")";}
btnRemove.addEventListener("click",()=>{if(selected<0)return;saveHistory();const b=detected[selected].bbox,color=averageBorderColor(b),pad=Math.max(2,Math.round(Math.min(b.x1-b.x0,b.y1-b.y0)*.08));ctx.fillStyle=color;ctx.fillRect(Math.max(0,b.x0-pad),Math.max(0,b.y0-pad),Math.min(canvas.width,b.x1+pad)-Math.max(0,b.x0-pad),Math.min(canvas.height,b.y1+pad)-Math.max(0,b.y0-pad));baseCtx.fillStyle=color;baseCtx.fillRect(Math.max(0,b.x0-pad),Math.max(0,b.y0-pad),Math.min(canvas.width,b.x1+pad)-Math.max(0,b.x0-pad),Math.min(canvas.height,b.y1+pad)-Math.max(0,b.y0-pad));detected.splice(selected,1);selected=-1;btnRemove.disabled=true;btnReplace.disabled=true;renderDetected();renderCanvas();$("imageTextMessage").textContent="Selected text area cleared. Complex backgrounds may need manual touch-up.";});
function currentText(){return $("imageTextValue").value.trim();}
function addOverlay(text,x,y){if(!text)return;const size=Math.max(8,Math.min(240,Number($("imageTextSize").value)||32));overlays.push({text,x,y,size,font:$("imageTextFont").value,color:$("imageTextColor").value});renderCanvas();btnUndo.disabled=false;}
btnAdd.addEventListener("click",()=>{const text=currentText();if(!text){$("imageTextMessage").textContent="Enter some Bangla or English text first.";return;}saveHistory();addOverlay(text,Math.round(canvas.width*.08),Math.round(canvas.height*.12));$("imageTextMessage").textContent="Text added. Drag it on the image to reposition." ;});
btnReplace.addEventListener("click",()=>{if(selected<0)return;const text=currentText();if(!text){$("imageTextMessage").textContent="Enter replacement text first.";return;}saveHistory();const b=detected[selected].bbox,color=averageBorderColor(b),pad=Math.max(2,Math.round((b.y1-b.y0)*.08));ctx.fillStyle=color;ctx.fillRect(Math.max(0,b.x0-pad),Math.max(0,b.y0-pad),Math.min(canvas.width,b.x1+pad)-Math.max(0,b.x0-pad),Math.min(canvas.height,b.y1+pad)-Math.max(0,b.y0-pad));baseCtx.fillStyle=color;baseCtx.fillRect(Math.max(0,b.x0-pad),Math.max(0,b.y0-pad),Math.min(canvas.width,b.x1+pad)-Math.max(0,b.x0-pad),Math.min(canvas.height,b.y1+pad)-Math.max(0,b.y0-pad));addOverlay(text,b.x0,b.y0);detected.splice(selected,1);selected=-1;btnReplace.disabled=true;btnRemove.disabled=true;renderDetected();renderCanvas();$("imageTextMessage").textContent="Replacement text added. Adjust its font, size or position if needed.";});
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
canvas.addEventListener("pointerdown",e=>{if(!overlays.length)return;const p=point(e);for(let i=overlays.length-1;i>=0;i--){const o=overlays[i];ctx.font=o.size+"px "+o.font;const w=ctx.measureText(o.text.split("\n")[0]).width;if(p.x>=o.x-8&&p.x<=o.x+w+12&&p.y>=o.y-8&&p.y<=o.y+o.size*1.5){dragIndex=i;dragOffset={x:p.x-o.x,y:p.y-o.y};canvas.setPointerCapture(e.pointerId);break;}}});
canvas.addEventListener("pointermove",e=>{if(dragIndex<0)return;const p=point(e),o=overlays[dragIndex];o.x=Math.max(0,Math.min(canvas.width,p.x-dragOffset.x));o.y=Math.max(0,Math.min(canvas.height,p.y-dragOffset.y));renderCanvas();});
canvas.addEventListener("pointerup",()=>{if(dragIndex>=0){dragIndex=-1;}});canvas.addEventListener("pointercancel",()=>dragIndex=-1);
btnUndo.addEventListener("click",()=>{const state=history.pop();if(state)restoreState(state);btnUndo.disabled=!history.length;});
btnReset.addEventListener("click",()=>{if(!sourceImage)return;saveHistory();detected=[];selected=-1;overlays=[];baseCanvas.width=sourceImage.naturalWidth;baseCanvas.height=sourceImage.naturalHeight;baseCtx.clearRect(0,0,baseCanvas.width,baseCanvas.height);baseCtx.drawImage(sourceImage,0,0);renderCanvas();renderDetected();btnRemove.disabled=true;btnReplace.disabled=true;$("imageTextMessage").textContent="Edits cleared. Original image restored.";});
$("imageTextDownload").addEventListener("click",()=>{if(!sourceImage)return;const format=$("imageTextFormat").value,link=document.createElement("a");link.href=canvas.toDataURL(format,0.94);link.download="edited-image."+(format==="image/jpeg"?"jpg":"png");document.body.appendChild(link);link.click();link.remove();});
})();
