import {Link} from "react-router-dom"

export default function Nav(){
    return(   
    <nav className="navbar">
        <ul>
            <li><Link to="/">HOME</Link></li>
            <li><Link to="/faq">FAQ</Link></li>
            <li><Link to="/about">ABOUT</Link></li>
            <li><Link to="/layout">LAYOUT</Link></li>
        </ul>
    </nav>
    )
}