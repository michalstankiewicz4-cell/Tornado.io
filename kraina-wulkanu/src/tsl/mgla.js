/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec4, float, step, vec3, length, If, mix, add, mul, fract, sqrt, sub, smoothstep, max, pow, dot, normalize } from 'three/tsl';
import { uO, uTm, uMg0, uWi, uBs, uVP, uKs } from '../dane.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, PI } from './atmosfera.js';


export const Mw = struct( {
	kl: 'vec4',
	Q: 'vec2',
	K: 'vec4'
}, 'Mw' );

export const mglaV = /*@__PURE__*/ Fn( ( [ f, g, q ] ) => {

	const r_ = Mw().toVar();
	r_.get( 'kl' ).assign( vec4( 0., 0., - 1., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'K' ).assign( vec4( 0. ) );
	const big = float( step( 50., f.w ) ).toVar();
	const v0 = vec3( f.xyz.sub( uO ) ).toVar();
	const d0 = float( length( v0 ) ).toVar();

	If( d0.greaterThan( mix( 260., 2600., big ) ), () => {

		return r_;

	} );

	const T0 = float( mix( 1.1, 6.5, big ).mul( add( .7, mul( .6, g.z ) ) ) ).toVar();
	const t = float( fract( uTm.div( T0 ).add( g.z.mul( 13.7 ) ) ) ).toVar();
	const h = float( sqrt( f.w ) ).toVar();
	const p = vec3( f.xyz ).toVar();
	const s = float( 0. ).toVar();
	const al = float( 0. ).toVar();

	If( g.w.greaterThan( .5 ), () => {

		/* mgla wzdluz spadajacej wody */

		const y = float( sub( 1., t.mul( .9 ) ) ).toVar();
		p.z.addAssign( f.w.mul( y ).mul( add( .35, mul( .6, g.z ) ) ) );
		p.xy.addAssign( g.xy.mul( add( 2., mul( 6., t ) ).add( mul( 3., sub( 1., y ) ) ) ).add( uMg0.zw.mul( uWi ).mul( 5. ).mul( t ) ) );
		s.assign( add( 2., mul( 6.5, t ) ) );
		al.assign( mul( .10, smoothstep( 0., .15, t ) ).mul( smoothstep( 1., .6, t ) ) );

	} ).Else( () => {

		const tt = float( t.mul( T0 ) ).toVar();
		const vz = float( h.mul( add( .55, mul( .6, fract( g.z.mul( 7.3 ) ) ) ) ) ).toVar();
		p.xy.addAssign( g.xy.mul( vz.mul( .55 ).mul( tt ).add( mix( 0., 9., big ).mul( t ) ) ).add( uMg0.zw.mul( uWi ).mul( mix( .5, 5., big ) ).mul( t ).mul( t ) ) );
		p.z.addAssign( mix( max( vz.mul( tt ).sub( mul( 4.9, tt ).mul( tt ) ), 0. ), add( 2., mul( 17., t ).mul( add( .4, fract( g.z.mul( 3.1 ) ) ) ) ), big ) );
		s.assign( mix( add( .16, mul( .10, h ) ), 3., big ).mul( add( 1., mix( 1.4, 2.6, big ).mul( t ) ) ) );
		al.assign( mix( .42, .17, big ).mul( smoothstep( 0., .1, t ) ).mul( pow( sub( 1., t ), 1.3 ) ) );

	} );

	const e = vec3( p.sub( uO ) ).toVar();
	const d = float( length( e ) ).toVar();
	const e2 = vec3( e.add( uBs.mul( vec3( q.mul( s ), 0. ) ) ) ).toVar();
	e2.z.subAssign( dot( e2.xy, e2.xy ).div( 12742000. ) );
	r_.get( 'kl' ).assign( uVP.mul( vec4( e2, 1. ) ) );
	const sh = float( sunSh( p.add( vec3( 0., 0., 2. ) ) ) ).toVar();
	const prz_ = float( pow( max( dot( normalize( e ), uKs ), 0. ), 6. ) ).toVar();
	const co = vec3( sunT( p.z ).mul( sh ).mul( add( .20, mul( .9, prz_ ) ) ).add( irr( p.z ).mul( .95 ) ).mul( .80 ).div( PI ) ).toVar();
	r_.get( 'K' ).assign( vec4( co, al.mul( smoothstep( 1., add( 3., s ), d ) ) ) );

	return r_;

}, { f: 'vec4', g: 'vec4', q: 'vec2', return: 'Mw' } );
