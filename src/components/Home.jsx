import Startbutton from "./Startbutton"
import photobooth from "../assets/photobooth.png"
import photobooth1 from "../assets/photobooth1.png"

export default function Homecontent(){
    return(
        <div className="content">
            <div className="center-animation"></div>
            <h1 className="text">Welcome to Photobooth</h1>
            <div className="photo">
                <img src={photobooth} className="booth-img" alt="photobooth-img" />
                <img src={photobooth1} alt="photobooth1-img" className="booth-img" />
            </div>
            <div className="start-btn">
            <Startbutton/>
            </div>
        </div>
    ) 
}