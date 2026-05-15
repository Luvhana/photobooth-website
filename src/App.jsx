import { Routes, Route} from "react-router-dom";
import Nav from "./components/Nav";
import Layout from "./pages/Layout";
import About from "./pages/About";
import Faq from "./pages/Faq";
import Home from "./components/Home";
import LayoutCustomize from "./pages/LayoutCustomize";
import TakePhotos from "./pages/TakePhotos";
import CustomizePhotostrip from "./pages/CustomizePhotostrip";
// import Camera from "./pages/Camera";
// import Customize from "./pages/Customize";

export default function App(){
  return(
  <>
    <Nav/>
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/layout" element={<Layout/>}/>
      <Route path="/layout/LayoutCustomize" element= {<LayoutCustomize/>}/>
      <Route path="/about" element={<About/>}/>
      <Route path="/faq" element={<Faq/>}/>
      <Route path="/TakePhotos" element={<TakePhotos/>}/>
      <Route path="/CustomizePhotostrip" element={<CustomizePhotostrip/>}/>
      {/* <Route path="/camera" element={<Camera/>}/>
      <Route path="/customize" element={<Customize/>}/> */}
    </Routes>
  </>
  );
}