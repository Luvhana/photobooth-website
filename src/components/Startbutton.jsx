import { useNavigate } from "react-router-dom"
import camera from "../assets/camera-outline.png"
export default function Startbutton(){
    const navigate=useNavigate();
    const handleStartClick=()=>{
        navigate("/layout")
    }
    return(
        <>
            
            <button className="btn" onClick={handleStartClick}>
                <img src={camera} className="camera-icon" alt="camera-icon" />
                Start</button>
        </>
    )
}