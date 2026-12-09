// A layer of the map that fails takes only itself down: the rest of the map
// and the app stay, and the layer tries again with the next change.
import { Component } from 'react'

export default class LayerGuard extends Component {
  state = { error: null, seen: null }

  static getDerivedStateFromError(error) { return { error } }

  static getDerivedStateFromProps(props, state) {
    return props.children !== state.seen ? { error: null, seen: props.children } : null
  }

  componentDidCatch(error) { console.error('Warstwa mapy nie dała się narysować:', error) }

  render() { return this.state.error ? null : this.props.children }
}
