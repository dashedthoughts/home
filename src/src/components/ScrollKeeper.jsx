import { Component } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { spotKeeper } from '../lib/scroll.js';

// Notes the spot on the page being left while it is still on screen, and puts it back on the way back.
// A class, because only getSnapshotBeforeUpdate runs before React takes the old page down.
class Keeper extends Component {
  hide = () => spotKeeper.save(this.props.location);
  componentDidMount() { window.addEventListener('pagehide', this.hide); spotKeeper.open(this.props.location); }
  componentWillUnmount() { window.removeEventListener('pagehide', this.hide); }
  getSnapshotBeforeUpdate(prev) { if (prev.location !== this.props.location) spotKeeper.leave(prev.location); return null; }
  componentDidUpdate(prev) { if (prev.location !== this.props.location) spotKeeper.arrive(this.props.location, prev.location, this.props.type); }
  render() { return null; }
}

export default function ScrollKeeper() {
  const location = useLocation(), type = useNavigationType();
  return <Keeper location={location} type={type} />;
}
