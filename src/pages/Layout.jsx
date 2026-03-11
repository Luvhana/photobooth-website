import { useNavigate } from "react-router-dom"
import layout1 from "../assets/layouts/Layout1.svg";
import layout2 from "../assets/layouts/Layout2.svg";
import layout3 from "../assets/layouts/Layout3.svg";


const layoutOptions=[
    {id:"layout1", frames: 2, asset: layout1, label:"Layout 1"},
    {id:"layout2",frames: 3, asset: layout2,label:"Layout 2"},
    {id:"layout3",frames: 4, asset: layout3,label:"Layout 3"},

]

export default function Layout(){
    const navigate = useNavigate();
    const handleLayoutSelect= (layoutId)=>{
        const selected = layoutOptions.find(option => option.id === layoutId);
        navigate("LayoutCustomize",{ state: {
            layoutId,
            frameCount: selected.frames
        }});
    };
    return(
        <main>
                <div className="progress-container">
                    <div className="step active">Choose Frame</div>
                    <div className="line"></div>
                    <div className="step">Take Photos</div>
                    <div className="line"></div>
                    <div className="step">Preview</div>
                    <div className="line"></div>
                    <div className="step">Customize</div>
                    <div className="line"></div>
                    <div className="step">Download & Share</div>
                </div>
                <div className="choose-layout">
                    <div className="center-layout-animation"/>
                    <p className="layout-text">Choose your Layout :)</p>
                    <div className="layout-settings">
                        {layoutOptions.map((option)=>(
                            <div className="layout-contents" key={option.id}>
                                <button className="layout-holder" onClick={()=> handleLayoutSelect(option.id)}>
                                    <img src={option.asset} alt={`${option.label}`} />
                                    <span className="layout-pill">{option.frames}</span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
        </main>
    );
}