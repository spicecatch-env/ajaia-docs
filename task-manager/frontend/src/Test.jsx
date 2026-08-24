

const Main = () =>{
    const log = "test";
    console.log(log);   

    function handleClick() {
        console.log("Button clicked!");
    }
   return(
    <div>
        <h1>Main Content</h1>
        <button onClick={handleClick}>Click Me</button>
    </div>
   )
}

const Header = () =>{
  function headerClick() {
  console.log("Header clicked!");
  }
   return(
    <div>
        <h1>Header Content</h1>
        <button onClick={headerClick}>Click Me</button>
        <Footer />
    </div>
   )
}

const Footer = () =>{
   return(
    <div>
        <h1>Footer Content</h1>
    </div>
   )
}